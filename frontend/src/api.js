const API = "http://localhost:4000/api";

export async function adminRegister(address) {
  console.log(address);
  const res = await fetch(`${API}/admin/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ address }),
  });
  return res.json();
}

export async function saveAsset(meta) {
  const res = await fetch(`${API}/assets`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(meta),
  });
  return res.json();
}

export async function fetchAssets() {
  const res = await fetch(`${API}/assets`);
  return res.json();
}

export async function fetchOwnerships(assetId) {
  const res = await fetch(`${API}/ownership/${assetId}`);
  return res.json();
}

export async function markSold(assetId, newOwner) {
  const res = await fetch(`${API}/assets/${assetId}/sold`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ newOwner }),
  });
  return res.json();
}

export async function recordOwnership(payload) {
  const res = await fetch(`${API}/ownership`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function getOwnership(assetId) {
  const res = await fetch(`${API}/ownership/${assetId}`);
  return res.json();
}

export async function requestAirdrop(to) {
  const r = await fetch(`${API}/airdrop`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ to }),
  });
  if (!r.ok) throw new Error((await r.json()).error || "Airdrop failed");
  return r.json();
}
