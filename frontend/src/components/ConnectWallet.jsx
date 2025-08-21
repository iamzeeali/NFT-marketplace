import React, { useEffect, useState } from "react";
import { BrowserProvider } from "ethers";

export default function ConnectWallet({ onReady }) {
  const [account, setAccount] = useState(null);

  async function connect() {
    if (!window.ethereum) {
      alert("Install MetaMask");
      return;
    }
    const provider = new BrowserProvider(window.ethereum);
    const [addr] = await provider.send("eth_requestAccounts", []);
    setAccount(addr);
    onReady(provider, addr); // <-- make sure we pass provider up
  }

  useEffect(() => {
    if (!window.ethereum) return;

    // If user switches accounts or networks, refresh provider+address
    const handleAccountsChanged = async (accs) => {
      if (!accs || !accs.length) {
        setAccount(null);
        onReady(null, null);
        return;
      }
      const provider = new BrowserProvider(window.ethereum);
      setAccount(accs[0]);
      onReady(provider, accs[0]);
    };

    const handleChainChanged = async () => {
      const provider = new BrowserProvider(window.ethereum);
      const accs = await provider.send("eth_accounts", []);
      const addr = accs[0] || null;
      setAccount(addr);
      onReady(addr ? provider : null, addr || null);
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);
    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [onReady]);

  return (
    <div style={{ border: "1px solid #ddd", padding: 12, marginBottom: 12 }}>
      <b>Wallet:</b> {account || "Not connected"}
      <button
        className="btn btn-primary"
        onClick={connect}
        style={{ marginLeft: 8 }}
      >
        {account ? "Reconnect" : "Connect"}
      </button>
    </div>
  );
}
