import React from "react";
import { dateTime } from "../format";

const Announcements = ({ rows, loading }) => (rows.length ? (
  <ul className="card divide-y divide-slate-200">
    {rows.map((n) => (
      <li key={n.id} className="px-5 py-4">
        <h2 className="font-semibold text-slate-900">{n.titulli}</h2>
        <p className="text-sm text-slate-600">{n.kursi} · {dateTime(n.data_postimit)}</p>
        <p className="mt-2 max-w-3xl whitespace-pre-wrap text-sm">{n.permbajtja}</p>
      </li>
    ))}
  </ul>
) : <p className="card px-4 py-10 text-center text-sm text-slate-600">{loading ? "Duke u ngarkuar..." : "Nuk ka njoftime."}</p>);

export default Announcements;
