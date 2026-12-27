import Swal from "sweetalert2";

export const success = (title) => Swal.fire({ toast: true, position: "top-end", icon: "success", title, timer: 2500, showConfirmButton: false });
export const failure = (text) => Swal.fire({ icon: "error", title: "Nuk u krye", text, confirmButtonText: "Në rregull", confirmButtonColor: "#2563eb" });
export const notice = (title, text) => Swal.fire({ icon: "success", title, text, confirmButtonText: "Në rregull", confirmButtonColor: "#2563eb" });
export const confirmAction = async (title, text, confirmButtonText = "Po, fshije") => (await Swal.fire({
  icon: "warning", title, text, showCancelButton: true, confirmButtonText, cancelButtonText: "Anulo", confirmButtonColor: "#b91c1c",
})).isConfirmed;
export const showPassword = (email, password, title = "Llogaria u krijua") => Swal.fire({
  icon: "success", title, text: `Email: ${email} · Fjalëkalimi i përkohshëm: ${password} · Shënoje tani, nuk shfaqet më.`,
  confirmButtonText: "E shënova", confirmButtonColor: "#2563eb", allowOutsideClick: false,
});
