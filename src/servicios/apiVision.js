const API_BASE = "http://localhost/api-vision";

export async function enviarEventoAPHP(contrato) {
  const res = await fetch(`${API_BASE}/eventos.php`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(contrato),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Error HTTP ${res.status}`);
  }
  return data;
}

export async function obtenerRegistrosPHP(limite = 30) {
  const res = await fetch(`${API_BASE}/eventos.php?limite=${limite}`);
  if (!res.ok) {
    throw new Error(`Error al consultar historial (${res.status})`);
  }
  return res.json();
}