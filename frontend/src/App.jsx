import React, { useState, useEffect } from 'react';
import { Shield, Lock, Mail, ChevronRight, Fingerprint, Activity, Users, ShieldCheck, Zap, Plus, Search, Unlock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { ethers } from 'ethers';
import InheritanceABI from './artifacts/Inheritance.json';

// --- CONFIGURATION ---
const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

export default function App() {
  // --- STATE MANAGEMENT ---
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isClaimMode, setIsClaimMode] = useState(false); 

  // Web3 & Contract State
  const [walletAddress, setWalletAddress] = useState("");
  const [isSyncing, setIsSyncing] = useState(false);
  const [searchAddress, setSearchAddress] = useState("");
  const [protocolStatus, setProtocolStatus] = useState(null);
  // Nominee Management State
  const [nominees, setNominees] = useState([]);
  const [nName, setNName] = useState("");
  const [nWallet, setNWallet] = useState("");
  const [nShare, setNShare] = useState(100);

  // --- 1. BLOCKCHAIN LOGIC (Phase 2) ---

 const connectWallet = async () => {
  if (typeof window.ethereum !== 'undefined') {
    try {

      // 🔥 1️⃣ Force Hardhat Network FIRST
      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: "0x7a69" }], // Hardhat = 31337
        });
      } catch (switchError) {
        if (switchError.code === 4902) {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [{
              chainId: "0x7a69",
              chainName: "Hardhat",
              rpcUrls: ["http://127.0.0.1:8545"],
              nativeCurrency: {
                name: "ETH",
                symbol: "ETH",
                decimals: 18,
              },
            }],
          });
        }
      }

      // 🔥 2️⃣ Allow user to choose MetaMask account
      await window.ethereum.request({
        method: 'wallet_requestPermissions',
        params: [{ eth_accounts: {} }],
      });

      // 🔥 3️⃣ Get selected account
      const accounts = await window.ethereum.request({
        method: 'eth_accounts'
      });

      const address = accounts[0];
      setWalletAddress(address);

      // 🔥 4️⃣ Link to backend if logged in
      if (isAuthenticated && email) {
        await axios.post("http://localhost:8000/auth/link-wallet", {
          email: email,
          wallet_address: address
        });
      }

    } catch (err) {
      console.error("Wallet connection failed:", err);
    }
  } else {
    alert("MetaMask not detected.");
  }
};

  const handleHeartbeat = async () => {
    if (!walletAddress) return alert("Please connect your wallet first.");
    setIsSyncing(true);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, InheritanceABI.abi, signer);
      const tx = await contract.checkIn();
      await tx.wait();
      alert("Protocol Updated: Heartbeat confirmed on-chain.");
    } catch (err) {
      console.error(err);
      alert("Transaction Failed.");
    } finally {
      setIsSyncing(false);
    }
  };

  // --- 2. NOMINEE & CLAIM LOGIC (Phase 3) ---

  const handleAddNominee = async (e) => {
    e.preventDefault();
    try {
      await axios.post("http://localhost:8000/auth/add-nominee", {
  email: email,
  name: nName,
  wallet_address: nWallet,
  share_percentage: parseInt(nShare)
});
      alert("Nominee registered.");
      setNName(""); setNWallet(""); fetchNominees();
    } catch (err) {
      alert("Failed to register nominee.");
    }
  };

  // --- PHASE 3 PART 3: CLAIM EXECUTION ---
  const handleClaim = async () => {
    if (!walletAddress) return alert("Please connect your wallet first.");
    setIsSyncing(true);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, InheritanceABI.abi, signer);
      
      const tx = await contract.claimInheritance();
      alert("Claim transaction submitted. Verifying owner inactivity...");
      await tx.wait();
      alert("Claim Successful: Your inheritance has been released to your wallet.");
    } catch (err) {
      alert("Claim Denied: The protocol period has not expired or you are not an authorized nominee.");
    } finally {
      setIsSyncing(false);
    }
  };
  const uploadToIPFS = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const res = await axios.post("https://api.pinata.cloud/pinning/pinFileToIPFS", formData, {
    headers: {
      'pinata_api_key': import.meta.env.VITE_PINATA_API_KEY, // Use env variable
      'pinata_secret_api_key': import.meta.env.VITE_PINATA_SECRET_KEY, // Use env variable
      "Content-Type": "multipart/form-data"
    }
  });
  return res.data.IpfsHash; 
};

  const checkProtocol = async () => {
    try {
      const res = await axios.get(`http://localhost:8000/auth/check-protocol/${searchAddress}`);
      setProtocolStatus(res.data);
    } catch (err) {
      alert("No active protocol found for this address.");
    }
  };

  const fetchNominees = async () => {
    try {
      const res = await axios.get(`http://localhost:8000/auth/nominees?email=${email}`);
      setNominees(res.data.nominees || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (isAuthenticated) fetchNominees();
  }, [isAuthenticated]);

  // --- 3. AUTH LOGIC (Phase 1) ---

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      const endpoint = isLogin ? 'login' : 'register';
      const res = await axios.post(`http://localhost:8000/auth/${endpoint}`, { email, password });
      if (isLogin) {
        localStorage.setItem('token', res.data.access_token);
        setIsAuthenticated(true);
      } else {
        alert("Registered. Please Login.");
        setIsLogin(true);
      }
    } catch (err) {
      alert("Auth Failed: Check credentials.");
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-white selection:bg-crypto-purple/30 scroll-smooth">
      {/* NAVBAR */}
      <nav className="fixed top-0 w-full z-50 px-8 py-5 flex justify-between items-center bg-[#0a0a0c]/80 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
          <Shield className="text-crypto-purple w-7 h-7" />
          <span className="text-lg font-bold tracking-tight">CryptoLegacy</span>
        </div>
        <button onClick={connectWallet} className="px-6 py-2 rounded-full bg-crypto-purple/10 border border-crypto-purple/30 text-crypto-purple text-[10px] font-bold uppercase tracking-wider hover:bg-crypto-purple/20 transition-all">
          {walletAddress ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}` : "Connect Wallet"}
        </button>
      </nav>

      {/* MAIN CONTENT */}
      <main className="pt-32 pb-20 flex flex-col items-center px-6">
        <AnimatePresence mode="wait">
          {!isAuthenticated ? (
            <motion.div key="auth" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass-card p-10 max-w-md w-full shadow-[0_0_50px_-12px_rgba(139,92,246,0.3)]">
              
              {/* ROLE TOGGLE */}
              <div className="flex bg-white/5 p-1 rounded-xl mb-8">
                <button onClick={() => setIsClaimMode(false)} className={`flex-1 py-2 text-[10px] uppercase font-bold rounded-lg transition-all ${!isClaimMode ? 'bg-crypto-purple text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}>Vault Owner</button>
                <button onClick={() => setIsClaimMode(true)} className={`flex-1 py-2 text-[10px] uppercase font-bold rounded-lg transition-all ${isClaimMode ? 'bg-crypto-purple text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}>Beneficiary</button>
              </div>

              {!isClaimMode ? (
                /* OWNER LOGIN */
                <form onSubmit={handleAuth} className="space-y-4">
                  <h2 className="text-xl font-bold mb-4">{isLogin ? 'Enter Vault' : 'New Identity'}</h2>
                  <div className="relative group"><Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-600 group-focus-within:text-crypto-purple"/><input type="email" className="input-field !text-sm" placeholder="Email" onChange={(e) => setEmail(e.target.value)} required /></div>
                  <div className="relative group"><Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-600 group-focus-within:text-crypto-purple"/><input type="password" className="input-field !text-sm" placeholder="Key" onChange={(e) => setPassword(e.target.value)} required /></div>
                  <button type="submit" className="w-full neon-button py-4 mt-4">{isLogin ? 'Unlock Vault' : 'Secure Identity'}</button>
                  <button type="button" onClick={() => setIsLogin(!isLogin)} className="w-full text-center text-[10px] text-gray-500 mt-6 uppercase tracking-widest">{isLogin ? "Register Account" : "Back to Login"}</button>
                </form>
              ) : (
                /* BENEFICIARY CLAIM UI - UPDATED PART 3 */
                <div className="space-y-6 text-left">
                  <h2 className="text-xl font-bold">Protocol Search</h2>
                  <p className="text-[11px] text-gray-400">Search for a legacy protocol using the owner's public wallet address.</p>
                  <div className="relative group">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-600"/>
                    <input type="text" className="input-field !text-sm" placeholder="Owner Wallet (0x...)" onChange={(e) => setSearchAddress(e.target.value)} />
                  </div>
                  <button onClick={checkProtocol} className="w-full py-4 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-white/10 transition-all">Verify Eligibility</button>
                  
                  {protocolStatus && (
                    <div className="mt-6 p-4 bg-crypto-purple/10 border border-crypto-purple/30 rounded-2xl">
                      <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">Status Found</p>
                      <p className="text-sm font-bold">Owner: {protocolStatus.owner}</p>
                      <p className="text-[11px] text-green-400 mt-2 flex items-center gap-1"><ShieldCheck className="w-3 h-3"/> {protocolStatus.status}</p>
                      
                      {/* ACTION BUTTON FOR BENEFICIARY */}
                      <button 
                        onClick={handleClaim}
                        disabled={isSyncing}
                        className="w-full mt-4 py-3 bg-green-500/20 border border-green-500/50 rounded-xl text-[10px] font-bold uppercase text-green-400 hover:bg-green-500/30 transition-all flex items-center justify-center gap-2"
                      >
                        {isSyncing ? <Zap className="w-3 h-3 animate-spin"/> : <Unlock className="w-3 h-3"/>}
                        {isSyncing ? "Verifying..." : "Execute Inheritance Claim"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          ) : (
            /* OWNER DASHBOARD */
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-5xl w-full space-y-8">
              <div className="glass-card p-8 border-crypto-purple/30 bg-crypto-purple/5 flex flex-col md:flex-row justify-between items-center gap-6">
                <div className="text-left">
                  <div className="flex items-center gap-3 mb-2"><div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div><h3 className="text-2xl font-bold uppercase">Heartbeat Active</h3></div>
                  <p className="text-gray-400 text-sm max-w-md">Your crypto legacy is monitored. Send a pulse signal to verify you are still active.</p>
                </div>
                <button onClick={handleHeartbeat} disabled={isSyncing} className="neon-button px-10 py-5 flex items-center gap-3">{isSyncing ? <Zap className="animate-spin" /> : <Fingerprint />}{isSyncing ? "Syncing..." : "Send Pulse"}</button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
                <div className="glass-card p-6 border-white/10 col-span-1">
                  <h3 className="font-bold mb-6 flex items-center gap-2"><Plus className="w-4 h-4 text-crypto-purple"/> Add Heir</h3>
                  <form onSubmit={handleAddNominee} className="space-y-4">
                    <input type="text" placeholder="Name" className="input-field !py-2.5 !text-xs" value={nName} onChange={(e) => setNName(e.target.value)} required />
                    <input type="text" placeholder="Wallet (0x...)" className="input-field !py-2.5 !text-xs" value={nWallet} onChange={(e) => setNWallet(e.target.value)} required />
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] text-gray-500 uppercase font-bold">Share %</span>
                      <input type="number" className="input-field !py-2 !w-20" value={nShare} onChange={(e) => setNShare(e.target.value)} />
                    </div>
                    <button type="submit" className="w-full py-3 bg-crypto-purple/20 border border-crypto-purple/50 rounded-xl text-[10px] font-bold uppercase">Register Beneficiary</button>
                  </form>
                </div>

                <div className="glass-card p-6 border-white/10 col-span-2">
                  <h3 className="font-bold mb-6 flex items-center gap-2"><Users className="w-4 h-4 text-crypto-purple"/> Active Beneficiaries</h3>
                  <div className="space-y-3">
                    {nominees.length > 0 ? nominees.map((n, i) => (
                      <div key={i} className="flex justify-between items-center p-4 bg-white/5 rounded-2xl border border-white/5">
                        <div><p className="font-bold text-sm">{n.name}</p><p className="text-[10px] text-gray-500 font-mono">{n.wallet_address}</p></div>
                        <div className="text-right"><p className="text-crypto-purple font-bold">{n.share_percentage}%</p></div>
                      </div>
                    )) : <p className="text-gray-600 text-xs text-center py-10">No beneficiaries registered yet.</p>}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}