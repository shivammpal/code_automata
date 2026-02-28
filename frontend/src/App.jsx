import React, { useState, useEffect } from 'react';
import { Shield, Lock, Mail, ChevronRight, Fingerprint, Activity, Users, ShieldCheck, Zap, Plus, Search, Unlock, Heart, Clock, Award, Globe, FileKey, ChevronDown, Twitter, Github, ExternalLink } from 'lucide-react';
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
  const [nEmail, setNEmail] = useState("");
  const [nWallet, setNWallet] = useState("");
  const [nShare, setNShare] = useState(100);
  const [timeLeft, setTimeLeft] = useState("");
  const [nextPulseDate, setNextPulseDate] = useState("");

  // UI State
  const [showAuth, setShowAuth] = useState(false);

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
      await axios.post(`http://localhost:8000/auth/add-nominee?email=${email}`, {
        name: nName,
        email: nEmail,
        wallet_address: nWallet,
        share_percentage: parseInt(nShare),
        document_cid: ""
      });
      alert("Nominee registered and invitation email sent.");
      setNName(""); setNEmail(""); setNWallet("");
      fetchNominees();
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

  // Scroll to auth section
  const scrollToAuth = () => {
    setShowAuth(true);
    document.getElementById('auth-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const updateTimer = async () => {
  if (window.ethereum && walletAddress) {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, InheritanceABI.abi, provider);
      
      const lastPulse = await contract.lastCheckIn();
      const period = await contract.inactivityPeriod();
      
      const expiry = Number(lastPulse) + Number(period);
      const now = Math.floor(Date.now() / 1000);
      const diff = expiry - now;

      if (diff <= 0) {
        setTimeLeft("EXPIRED");
      } else {
        const days = Math.floor(diff / 86400);
        const hours = Math.floor((diff % 86400) / 3600);
        const mins = Math.floor((diff % 3600) / 60);
        setTimeLeft(`${days}d ${hours}h ${mins}m remaining`);
      }
    } catch (err) {
      console.error("Timer Error:", err);
    }
  }
};

useEffect(() => {
  const interval = setInterval(updateTimer, 60000); // Update every minute
  updateTimer();
  return () => clearInterval(interval);
}, [walletAddress]);

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-white selection:bg-crypto-purple/30 scroll-smooth relative overflow-x-hidden">
      {/* Animated Background Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="orb w-96 h-96 bg-crypto-purple/30 -top-48 -left-48"></div>
        <div className="orb w-80 h-80 bg-crypto-blue/30 top-1/2 -right-40 float-delay-1"></div>
        <div className="orb w-64 h-64 bg-cyan-500/20 bottom-20 left-1/3 float-delay-2"></div>
      </div>
      
      {/* Grid Pattern Overlay */}
      <div className="fixed inset-0 pointer-events-none grid-pattern opacity-50"></div>

      {/* NAVBAR */}
      <nav className="fixed top-0 w-full z-50 px-6 py-4 flex justify-between items-center bg-[#0a0a0c]/80 backdrop-blur-xl border-b border-white/5">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
          <div className="relative">
            <Shield className="text-crypto-purple w-8 h-8" />
            <div className="absolute inset-0 bg-crypto-purple/30 blur-xl"></div>
          </div>
          <span className="text-xl font-bold tracking-tight text-gradient">CryptoLegacy</span>
        </div>
        
        <div className="hidden md:flex items-center gap-8">
          <button onClick={() => document.getElementById('features')?.scrollIntoView({behavior: 'smooth'})} className="text-sm text-gray-400 hover:text-white transition-colors">Features</button>
          <button onClick={() => document.getElementById('how-it-works')?.scrollIntoView({behavior: 'smooth'})} className="text-sm text-gray-400 hover:text-white transition-colors">How It Works</button>
          <button onClick={() => document.getElementById('stats')?.scrollIntoView({behavior: 'smooth'})} className="text-sm text-gray-400 hover:text-white transition-colors">Stats</button>
        </div>

        <button onClick={connectWallet} className="px-6 py-2.5 rounded-full bg-gradient-to-r from-crypto-purple to-crypto-blue text-white text-sm font-semibold hover:shadow-[0_0_30px_rgba(139,92,246,0.5)] transition-all flex items-center gap-2">
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
          {walletAddress ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}` : "Connect Wallet"}
        </button>
      </nav>

      {/* MAIN CONTENT */}
      <main className="relative z-10">
        {/* HERO SECTION */}
        {!isAuthenticated && !showAuth && (
          <section className="min-h-screen flex flex-col items-center justify-center pt-32 pb-20 px-6 relative">
            <div className="max-w-5xl w-full text-center space-y-8">
              {/* Hero Badge */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm text-gray-300"
              >
                <Zap className="w-4 h-4 text-crypto-purple" />
                <span>Secure Blockchain Inheritance Protocol</span>
              </motion.div>

              {/* Hero Title */}
              <motion.h1 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-5xl md:text-7xl font-bold leading-tight"
              >
                Preserve Your <span className="text-gradient">Digital Legacy</span> Forever
              </motion.h1>

              {/* Hero Subtitle */}
              <motion.p 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-xl text-gray-400 max-w-2xl mx-auto"
              >
                The decentralized inheritance protocol that ensures your crypto assets reach your loved ones automatically. No intermediaries, complete security.
              </motion.p>

              {/* CTA Buttons */}
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="flex flex-col sm:flex-row items-center justify-center gap-4"
              >
                <button onClick={scrollToAuth} className="neon-button px-10 py-5 flex items-center gap-3 text-lg">
                  <ShieldCheck className="w-5 h-5" />
                  Get Started
                </button>
                <button onClick={() => document.getElementById('how-it-works')?.scrollIntoView({behavior: 'smooth'})} className="px-10 py-5 rounded-xl font-bold border border-white/20 hover:bg-white/5 transition-all flex items-center gap-3 text-lg">
                  Learn More
                  <ChevronRight className="w-5 h-5" />
                </button>
              </motion.div>

              {/* Hero Visual */}
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4 }}
                className="mt-16 relative"
              >
                <div className="glass-card p-8 max-w-3xl mx-auto gradient-border">
                  <div className="flex items-center justify-center gap-8 flex-wrap">
                    <div className="text-center">
                      <div className="w-16 h-16 rounded-2xl bg-crypto-purple/20 flex items-center justify-center mx-auto mb-3">
                        <Heart className="w-8 h-8 text-crypto-purple" />
                      </div>
                      <p className="text-sm text-gray-400">Set Pulse</p>
                    </div>
                    <ChevronRight className="w-6 h-6 text-gray-600" />
                    <div className="text-center">
                      <div className="w-16 h-16 rounded-2xl bg-crypto-blue/20 flex items-center justify-center mx-auto mb-3">
                        <Clock className="w-8 h-8 text-crypto-blue" />
                      </div>
                      <p className="text-sm text-gray-400">Wait Period</p>
                    </div>
                    <ChevronRight className="w-6 h-6 text-gray-600" />
                    <div className="text-center">
                      <div className="w-16 h-16 rounded-2xl bg-green-500/20 flex items-center justify-center mx-auto mb-3">
                        <Users className="w-8 h-8 text-green-400" />
                      </div>
                      <p className="text-sm text-gray-400">Transfer</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Scroll Indicator */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="absolute bottom-10 left-1/2 -translate-x-1/2"
            >
              <div className="w-6 h-10 rounded-full border-2 border-white/20 flex items-start justify-center p-2">
                <motion.div 
                  animate={{ y: [0, 12, 0] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className="w-1.5 h-1.5 bg-crypto-purple rounded-full"
                />
              </div>
            </motion.div>
          </section>
        )}

        {/* FEATURES SECTION */}
        {!isAuthenticated && !showAuth && (
          <section id="features" className="py-24 px-6">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-4xl font-bold mb-4">Why Choose <span className="text-gradient">CryptoLegacy</span></h2>
                <p className="text-gray-400 max-w-2xl mx-auto">Experience the future of digital asset inheritance with our cutting-edge protocol.</p>
              </div>

              <div className="grid md:grid-cols-3 gap-8">
                {[
                  {
                    icon: <ShieldCheck className="w-8 h-8" />,
                    title: "Bank-Grade Security",
                    description: "Your assets are protected by military-grade encryption and decentralized smart contracts.",
                    color: "crypto-purple"
                  },
                  {
                    icon: <Fingerprint className="w-8 h-8" />,
                    title: "Biometric Verification",
                    description: "Advanced heartbeat monitoring ensures you're still active before any transfer occurs.",
                    color: "crypto-blue"
                  },
                  {
                    icon: <Globe className="w-8 h-8" />,
                    title: "Global Access",
                    description: "Anyone, anywhere can claim their inheritance with just a connected wallet.",
                    color: "cyan-500"
                  }
                ].map((feature, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    viewport={{ once: true }}
                    className="feature-card glass-card p-8 text-left"
                  >
                    <div className={`w-14 h-14 rounded-2xl bg-${feature.color}/20 flex items-center justify-center mb-6 text-${feature.color}`}>
                      {feature.icon}
                    </div>
                    <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                    <p className="text-gray-400 text-sm leading-relaxed">{feature.description}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* HOW IT WORKS SECTION */}
        {!isAuthenticated && !showAuth && (
          <section id="how-it-works" className="py-24 px-6 bg-white/[0.02]">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-4xl font-bold mb-4">How It <span className="text-gradient">Works</span></h2>
                <p className="text-gray-400 max-w-2xl mx-auto">Three simple steps to secure your digital legacy.</p>
              </div>

              <div className="grid md:grid-cols-3 gap-8 relative">
                {/* Connection Line (Desktop) */}
                <div className="hidden md:block absolute top-24 left-1/4 right-1/4 h-0.5 bg-gradient-to-r from-crypto-purple via-crypto-blue to-green-500 opacity-30"></div>

                {[
                  {
                    step: "01",
                    title: "Create Your Vault",
                    description: "Register with your email, connect your wallet, and create your secure inheritance vault.",
                    icon: <FileKey className="w-6 h-6" />
                  },
                  {
                    step: "02",
                    title: "Add Beneficiaries",
                    description: "Specify who should receive your assets and their share percentages.",
                    icon: <Users className="w-6 h-6" />
                  },
                  {
                    step: "03",
                    title: "Stay Active",
                    description: "Simply check in periodically. If you're inactive, your assets transfer automatically.",
                    icon: <Heart className="w-6 h-6" />
                  }
                ].map((item, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.15 }}
                    viewport={{ once: true }}
                    className="relative text-center"
                  >
                    <div className="glass-card p-8 h-full">
                      <div className="step-number mx-auto mb-6 text-white">{item.step}</div>
                      <div className="w-12 h-12 rounded-xl bg-crypto-purple/20 flex items-center justify-center mx-auto mb-4 text-crypto-purple">
                        {item.icon}
                      </div>
                      <h3 className="text-xl font-bold mb-3">{item.title}</h3>
                      <p className="text-gray-400 text-sm">{item.description}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* STATS SECTION */}
        {!isAuthenticated && !showAuth && (
          <section id="stats" className="py-24 px-6">
            <div className="max-w-6xl mx-auto">
              <div className="glass-card p-12 gradient-border">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
                  {[
                    { value: "$50M+", label: "Assets Protected" },
                    { value: "12,000+", label: "Active Users" },
                    { value: "99.9%", label: "Uptime" },
                    { value: "0", label: "Security Breaches" }
                  ].map((stat, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, scale: 0.9 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.1 }}
                      viewport={{ once: true }}
                    >
                      <div className="text-4xl font-bold text-gradient mb-2">{stat.value}</div>
                      <div className="text-gray-400 text-sm">{stat.label}</div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TRUST & SECURITY SECTION */}
        {!isAuthenticated && !showAuth && (
          <section className="py-24 px-6 bg-white/[0.02]">
            <div className="max-w-6xl mx-auto text-center">
              <h2 className="text-3xl font-bold mb-12">Trusted & <span className="text-gradient">Secure</span></h2>
              <div className="flex flex-wrap items-center justify-center gap-12 opacity-60">
                {[
                  { name: "Chainlink", icon: "🔗" },
                  { name: "OpenZeppelin", icon: "🛡️" },
                  { name: "Etherscan", icon: "🔍" },
                  { name: "CertiK", icon: "✓" }
                ].map((partner, index) => (
                  <div key={index} className="text-2xl flex items-center gap-2 text-gray-400">
                    <span>{partner.icon}</span>
                    <span className="text-lg font-semibold">{partner.name}</span>
                  </div>
                ))}
              </div>
              
              <div className="mt-16 grid md:grid-cols-3 gap-6">
                {[
                  { title: "Audited Smart Contracts", desc: "All contracts audited by top security firms" },
                  { title: "Non-Custodial", desc: "You maintain full control of your assets" },
                  { title: "24/7 Monitoring", desc: "Round-the-clock protocol surveillance" }
                ].map((badge, index) => (
                  <div key={index} className="glass-card p-6 flex items-center gap-4">
                    <Award className="w-8 h-8 text-crypto-purple flex-shrink-0" />
                    <div className="text-left">
                      <h4 className="font-bold text-sm">{badge.title}</h4>
                      <p className="text-gray-400 text-xs">{badge.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* AUTH SECTION */}
        <section id="auth-section" className="min-h-screen flex flex-col items-center justify-center py-20 px-6">
          <AnimatePresence mode="wait">
            {!isAuthenticated ? (
              <motion.div 
                key="auth" 
                initial={{ opacity: 0, scale: 0.95 }} 
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="glass-card p-10 max-w-md w-full shadow-[0_0_80px_-12px_rgba(139,92,246,0.4)]"
              >
                {/* ROLE TOGGLE */}
                <div className="flex bg-white/5 p-1 rounded-2xl mb-8">
                  <button 
                    onClick={() => { setIsClaimMode(false); setShowAuth(true); }} 
                    className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all ${!isClaimMode ? 'bg-gradient-to-r from-crypto-purple to-crypto-blue text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}
                  >
                    Vault Owner
                  </button>
                  <button 
                    onClick={() => { setIsClaimMode(true); setShowAuth(true); }} 
                    className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all ${isClaimMode ? 'bg-gradient-to-r from-crypto-purple to-crypto-blue text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}
                  >
                    Beneficiary
                  </button>
                </div>

                {!isClaimMode ? (
                  /* OWNER LOGIN */
                  <form onSubmit={handleAuth} className="space-y-5">
                    <h2 className="text-2xl font-bold mb-2">{isLogin ? 'Enter Your Vault' : 'Create Identity'}</h2>
                    <p className="text-gray-400 text-sm mb-6">{isLogin ? 'Access your secure inheritance vault' : 'Register to start protecting your assets'}</p>
                    
                    <div className="relative group">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-crypto-purple transition-colors"/>
                      <input 
                        type="email" 
                        className="input-field pl-12 !py-4 text-sm" 
                        placeholder="Email Address" 
                        onChange={(e) => setEmail(e.target.value)} 
                        required 
                      />
                    </div>
                    
                    <div className="relative group">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-crypto-purple transition-colors"/>
                      <input 
                        type="password" 
                        className="input-field pl-12 !py-4 text-sm" 
                        placeholder="Password" 
                        onChange={(e) => setPassword(e.target.value)} 
                        required 
                      />
                    </div>
                    
                    <button type="submit" className="w-full neon-button py-5 mt-6 flex items-center justify-center gap-2">
                      <ShieldCheck className="w-5 h-5" />
                      {isLogin ? 'Unlock Vault' : 'Create Account'}
                    </button>
                    
                    <button 
                      type="button" 
                      onClick={() => setIsLogin(!isLogin)} 
                      className="w-full text-center text-sm text-gray-500 mt-6 hover:text-white transition-colors"
                    >
                      {isLogin ? "Don't have an account? " : "Already have an account? "}
                      <span className="text-crypto-purple font-semibold">{isLogin ? "Register" : "Login"}</span>
                    </button>
                  </form>
                ) : (
                  /* BENEFICIARY CLAIM UI */
                  <div className="space-y-6 text-left">
                    <div>
                      <h2 className="text-2xl font-bold mb-2">Claim Inheritance</h2>
                      <p className="text-gray-400 text-sm">Search for a legacy protocol using the owner's wallet address.</p>
                    </div>
                    
                    <div className="relative group">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500"/>
                      <input 
                        type="text" 
                        className="input-field pl-12 !py-4 text-sm" 
                        placeholder="Owner Wallet (0x...)" 
                        onChange={(e) => setSearchAddress(e.target.value)} 
                      />
                    </div>
                    
                    <button 
                      onClick={checkProtocol} 
                      className="w-full py-5 bg-white/5 border border-white/10 rounded-2xl text-sm font-bold hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                    >
                      <Activity className="w-4 h-4" />
                      Verify Eligibility
                    </button>
                    
                    {protocolStatus && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-6 p-5 bg-gradient-to-r from-crypto-purple/20 to-crypto-blue/20 border border-crypto-purple/30 rounded-2xl"
                      >
                        <div className="flex items-center gap-2 mb-3">
                          <ShieldCheck className="w-5 h-5 text-green-400" />
                          <span className="text-sm font-bold">Protocol Active</span>
                        </div>
                        <p className="text-xs text-gray-400 mb-1">Owner Address</p>
                        <p className="text-sm font-mono mb-4">{protocolStatus.owner}</p>
                        <p className="text-xs text-gray-400 mb-1">Status</p>
                        <p className="text-sm text-green-400 font-semibold">{protocolStatus.status}</p>
                        
                        {/* ACTION BUTTON FOR BENEFICIARY */}
                        <button 
                          onClick={handleClaim}
                          disabled={isSyncing}
                          className="w-full mt-5 py-4 bg-green-500/20 border border-green-500/50 rounded-xl text-sm font-bold text-green-400 hover:bg-green-500/30 transition-all flex items-center justify-center gap-2"
                        >
                          {isSyncing ? <Zap className="w-4 h-4 animate-spin"/> : <Unlock className="w-4 h-4"/>}
                          {isSyncing ? "Verifying..." : "Execute Inheritance Claim"}
                        </button>
                      </motion.div>
                    )}
                  </div>
                )}
              </motion.div>
            ) : (
              /* OWNER DASHBOARD */
              <motion.div 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }} 
                className="max-w-5xl w-full space-y-8"
              >
                {/* Dashboard Header */}
                <div className="text-center mb-10">
                  <h2 className="text-3xl font-bold mb-2">Your <span className="text-gradient">Dashboard</span></h2>
                  <p className="text-gray-400">Manage your inheritance vault and beneficiaries</p>
                </div>

                {/* Heartbeat Card */}
                <div className="glass-card p-8 border-crypto-purple/30 bg-gradient-to-r from-crypto-purple/10 to-crypto-blue/5 flex flex-col md:flex-row justify-between items-center gap-6">
                  <div className="text-left">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="relative">
                        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        <div className="pulse-ring w-3 h-3 bg-green-500"></div>
                      </div>
                      <h3 className="text-2xl font-bold">Heartbeat Active</h3>
                    </div>
                    <p className="text-gray-400 text-sm max-w-md">Your crypto legacy is being monitored. Send a pulse signal to verify you are still active. If you miss check-ins, your assets will be transferred to beneficiaries.</p>
                    <div className="flex items-center gap-2 mt-4 text-purple-400 font-mono text-sm">
                      <Clock className="w-4 h-4" /> 
                      <span>Next Pulse Required In: {timeLeft || "Loading..."}</span>
                    </div>
                  </div>
                  <button 
                    onClick={handleHeartbeat} 
                    disabled={isSyncing} 
                    className="neon-button px-10 py-5 flex items-center gap-3 min-w-[200px] justify-center"
                  >
                    {isSyncing ? <Zap className="animate-spin" /> : <Fingerprint />}
                    {isSyncing ? "Syncing..." : "Send Pulse"}
                  </button>
                </div>

                {/* Nominee Management */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
                  {/* Add Nominee Form */}
                  <div className="glass-card p-6 border-white/10 col-span-1">
                    <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
                      <Plus className="w-5 h-5 text-crypto-purple"/> 
                      Add Heir
                    </h3>
                    <form onSubmit={handleAddNominee} className="space-y-4">
                      <input 
                        type="text" placeholder="Name" className="input-field !py-2.5 !text-xs" 
                        value={nName} onChange={(e) => setNName(e.target.value)} required 
                      />
                      <input 
                        type="email" placeholder="Nominee Email" className="input-field !py-2.5 !text-xs" 
                        value={nEmail} onChange={(e) => setNEmail(e.target.value)} required 
                      />
                      <input 
                        type="text" placeholder="Wallet (0x...)" className="input-field !py-2.5 !text-xs" 
                        value={nWallet} onChange={(e) => setNWallet(e.target.value)} required 
                      />
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] text-gray-500 uppercase font-bold">Share %</span>
                        <input 
                          type="number" className="input-field !py-2 !w-20" 
                          value={nShare} onChange={(e) => setNShare(e.target.value)} 
                        />
                      </div>
                      <button type="submit" className="w-full py-3 bg-crypto-purple/20 border border-crypto-purple/50 rounded-xl text-[10px] font-bold uppercase">
                        Register & Notify Beneficiary
                      </button>
                    </form>
                  </div>

                  {/* Nominees List */}
                  <div className="glass-card p-6 border-white/10 col-span-2">
                    <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
                      <Users className="w-5 h-5 text-crypto-purple"/> 
                      Active Beneficiaries
                    </h3>
                    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                      {nominees.length > 0 ? nominees.map((n, i) => (
                        <motion.div 
                          key={i}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.1 }}
                          className="flex justify-between items-center p-5 bg-white/5 rounded-2xl border border-white/5 hover:border-crypto-purple/30 transition-all"
                        >
                          <div>
                            <p className="font-bold">{n.name}</p>
                            <p className="text-xs text-gray-500 font-mono mt-1">{n.wallet_address}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-crypto-purple font-bold text-lg">{n.share_percentage}%</p>
                            <p className="text-xs text-gray-500">share</p>
                          </div>
                        </motion.div>
                      )) : (
                        <div className="text-center py-16">
                          <Users className="w-12 h-12 text-gray-700 mx-auto mb-4" />
                          <p className="text-gray-500">No beneficiaries registered yet.</p>
                          <p className="text-gray-600 text-sm mt-1">Add your first beneficiary above.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* FOOTER */}
        {!isAuthenticated && !showAuth && (
          <footer className="py-16 px-6 border-t border-white/5">
            <div className="max-w-6xl mx-auto">
              <div className="grid md:grid-cols-4 gap-12 mb-12">
                {/* Brand */}
                <div className="col-span-1 md:col-span-2">
                  <div className="flex items-center gap-2 mb-4">
                    <Shield className="text-crypto-purple w-6 h-6" />
                    <span className="text-lg font-bold">CryptoLegacy</span>
                  </div>
                  <p className="text-gray-400 text-sm max-w-sm">
                    The most secure decentralized inheritance protocol. Your digital assets, your way.
                  </p>
                </div>

                {/* Links */}
                <div>
                  <h4 className="font-bold mb-4">Protocol</h4>
                  <ul className="space-y-2 text-sm text-gray-400">
                    <li><a href="#" className="hover:text-crypto-purple transition-colors">Documentation</a></li>
                    <li><a href="#" className="hover:text-crypto-purple transition-colors">Smart Contracts</a></li>
                    <li><a href="#" className="hover:text-crypto-purple transition-colors">Security Audit</a></li>
                    <li><a href="#" className="hover:text-crypto-purple transition-colors">API Reference</a></li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-bold mb-4">Company</h4>
                  <ul className="space-y-2 text-sm text-gray-400">
                    <li><a href="#" className="hover:text-crypto-purple transition-colors">About Us</a></li>
                    <li><a href="#" className="hover:text-crypto-purple transition-colors">Careers</a></li>
                    <li><a href="#" className="hover:text-crypto-purple transition-colors">Blog</a></li>
                    <li><a href="#" className="hover:text-crypto-purple transition-colors">Contact</a></li>
                  </ul>
                </div>
              </div>

              {/* Bottom Bar */}
              <div className="flex flex-col md:flex-row justify-between items-center pt-8 border-t border-white/5">
                <p className="text-gray-500 text-sm">© 2024 CryptoLegacy. All rights reserved.</p>
                <div className="flex items-center gap-6 mt-4 md:mt-0">
                  <a href="#" className="text-gray-500 hover:text-white transition-colors"><Twitter className="w-5 h-5" /></a>
                  <a href="#" className="text-gray-500 hover:text-white transition-colors"><Github className="w-5 h-5" /></a>
                  <a href="#" className="text-gray-500 hover:text-white transition-colors"><ExternalLink className="w-5 h-5" /></a>
                </div>
              </div>
            </div>
          </footer>
        )}
      </main>
    </div>
  );
}
