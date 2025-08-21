import React, { useState } from "react";
import AccountsPanel from "./components/AccountsPanel.jsx";
import RegisterAirdrop from "./components/RegisterAirdrop.jsx";
import BuyMoneyTokens from "./components/BuyMoneyTokens.jsx";
import ListAsset from "./components/ListAsset.jsx";
import Market from "./components/Market.jsx";
import { useRole } from "./roles/RoleContext.jsx";

import artifact from "../../backend/src/eth/abi.json";
const ABI = artifact.abi;
let CONTRACT_ADDRESS = (import.meta.env.VITE_CONTRACT_ADDRESS || "")
  .trim()
  .replace(/['"`\u200B-\u200D\uFEFF]/g, "");

export default function App() {
  const [provider, setProvider] = useState(null);
  const [activeAddr, setActiveAddr] = useState(null);
  const { role, sellerAddr, buyerAddr } = useRole();

  async function onProviderReady(p) {
    setProvider(p);
    const accs = await p.send("eth_accounts", []);
    setActiveAddr(accs[0] || null);
  }

  const roleAddr =
    role === "seller" ? sellerAddr : role === "buyer" ? buyerAddr : null;
  const roleMismatch =
    role &&
    roleAddr &&
    activeAddr &&
    roleAddr.toLowerCase() !== activeAddr.toLowerCase();

  return (
    <div
      style={{
        maxWidth: 980,
        margin: "30px auto",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <h1>NFT MARKETPLACE PoC</h1>

      <AccountsPanel
        onProviderReady={async (p) => {
          setProvider(p);
          const accs = await p.send("eth_requestAccounts", []);
          setActiveAddr(accs[0] || null);
        }}
      />

      {!provider && <div>Please install/connect MetaMask.</div>}

      {provider && (
        <>
          <div style={{ marginBottom: 12, fontSize: 13, opacity: 0.8 }}>
            Active address:{" "}
            {activeAddr
              ? `${activeAddr.slice(0, 6)}…${activeAddr.slice(-4)}`
              : "—"}{" "}
            • Role: {role || "—"}
          </div>

          {/* Airdrop & Money purchase are actions for whoever is active (often buyer) */}
          <RegisterAirdrop address={activeAddr} />
          <BuyMoneyTokens
            provider={provider}
            address={activeAddr}
            contractAddress={CONTRACT_ADDRESS}
            abi={ABI}
            disabled={!!roleMismatch}
          />

          {/* Seller-only: ListAsset (block if not seller or mismatch) */}
          <ListAsset
            provider={provider}
            address={activeAddr}
            contractAddress={CONTRACT_ADDRESS}
            abi={ABI}
            disabled={role !== "seller" || !!roleMismatch}
            role={role}
          />

          {/* Buyer-only: Market buy (block if not buyer or mismatch) */}
          <Market
            provider={provider}
            address={activeAddr}
            contractAddress={CONTRACT_ADDRESS}
            abi={ABI}
            disabled={role !== "buyer" || !!roleMismatch}
            role={role}
          />

          {roleMismatch && (
            <div style={{ marginTop: 10, color: "#b91c1c" }}>
              Switch MetaMask to the {role} address before continuing.
            </div>
          )}
        </>
      )}
    </div>
  );
}
