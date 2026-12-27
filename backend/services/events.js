// Rrjedha e ngjarjeve (stream processing).
// Me KAFKA_BROKERS: prodhuesi dërgon në Kafka dhe konsumatori i ruan në bazë.
// Pa Kafka: i njëjti përpunues thirret drejtpërdrejt, që sistemi të punojë edhe në zhvillim.
const crypto = require('crypto');
const { Kafka, logLevel } = require('kafkajs');
const { kafkaBrokers } = require('../config/env');
const { EnrollmentEvent } = require('../models');

const TOPIC = 'enrollment-events';
let producer = null;
let consumer = null;

// Idempotent: e njëjta ngjarje e dorëzuar dy herë ruhet vetëm një herë
async function handleEvent(event) {
  await EnrollmentEvent.findOrCreate({
    where: { event_id: event.event_id },
    defaults: { ...event, occurred_at: new Date(event.occurred_at) },
  });
}

async function publish(type, { student_id, course_id, description }) {
  const event = {
    event_id: crypto.randomUUID(), type, student_id, course_id, description, occurred_at: new Date().toISOString(),
  };
  try {
    if (producer) {
      await producer.send({ topic: TOPIC, messages: [{ key: String(course_id), value: JSON.stringify(event) }] });
    } else {
      await handleEvent(event);
    }
  } catch (err) {
    console.error('Kafka dështoi, ngjarja ruhet drejtpërdrejt:', err.message);
    // Regjistrimi ka përfunduar tashmë; një gabim i ngjarjes nuk duhet ta prishë
    await handleEvent(event).catch((e) => console.error('Ngjarja nuk u ruajt:', e.message));
  }
}

async function start() {
  if (!kafkaBrokers.length) return 'direkt';
  const kafka = new Kafka({ clientId: 'studentix', brokers: kafkaBrokers, logLevel: logLevel.ERROR, retry: { retries: 5 } });
  const admin = kafka.admin();
  await admin.connect();
  await admin.createTopics({ topics: [{ topic: TOPIC, numPartitions: 3 }] });
  await admin.disconnect();
  consumer = kafka.consumer({ groupId: 'studentix-activity' });
  await consumer.connect();
  await consumer.subscribe({ topic: TOPIC, fromBeginning: true });
  await consumer.run({
    eachMessage: async ({ message }) => {
      let event;
      try {
        event = JSON.parse(message.value.toString());
      } catch {
        console.error('Mesazh i pavlefshëm në Kafka, u kapërcye.');
        return;
      }
      await handleEvent(event);
    },
  });
  const p = kafka.producer();
  await p.connect();
  producer = p;
  return 'kafka';
}

async function stop() {
  await Promise.allSettled([producer?.disconnect(), consumer?.disconnect()]);
  producer = null;
  consumer = null;
}

module.exports = { publish, start, stop, handleEvent, TOPIC };
