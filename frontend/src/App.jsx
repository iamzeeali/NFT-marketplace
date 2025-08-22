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
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <h1
        className="navbar navbar-expand-lg bg-primary text-white px-4"
        style={{ fontSize: "20px" }}
      >
        <img src="/nft.png" alt="NFT" width={30} className="mx-3" /> NFT Bazar
      </h1>
      <div
        style={{
          padding: "0 15%",
        }}
      >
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
            {/* Airdrop & Money purchase are actions for whoever is active (often buyer) */}
            <RegisterAirdrop address={activeAddr} />
            {/* <BuyMoneyTokens
            provider={provider}
            address={activeAddr}
            contractAddress={CONTRACT_ADDRESS}
            abi={ABI}
            disabled={!!roleMismatch}
          /> */}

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
    </div>
  );
}
