import React, { createContext, useContext, useState, useMemo } from "react";

const RoleContext = createContext(null);

/**
 * Stores:
 *  - role: 'seller' | 'buyer' | null
 *  - sellerAddr, buyerAddr: mapped wallet addresses for each role
 *  - setRole, setSellerAddr, setBuyerAddr
 */
export function RoleProvider({ children }) {
  const [role, setRole] = useState(null);
  const [sellerAddr, setSellerAddr] = useState(null);
  const [buyerAddr, setBuyerAddr] = useState(null);

  const value = useMemo(
    () => ({
      role,
      setRole,
      sellerAddr,
      setSellerAddr,
      buyerAddr,
      setBuyerAddr,
    }),
    [role, sellerAddr, buyerAddr]
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be used inside <RoleProvider>");
  return ctx;
}
