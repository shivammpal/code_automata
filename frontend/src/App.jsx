import React, { useState } from 'react';
import { Shield, Lock, Mail, ChevronRight, Fingerprint, Activity, Users, ShieldCheck, Globe, Github, Twitter } from 'lucide-react';
import { motion } from 'framer-motion';
import axios from 'axios';

// --- Reusable Components ---

const Navbar = () => (
  <nav className="fixed top-0 w-full z-50 px-8 py-5 flex justify-between items-center bg-[#0a0a0c]/80 backdrop-blur-md border-b border-white/5">
    <div className="flex items-center gap-2 cursor-pointer" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
      <Shield className="text-crypto-purple w-7 h-7" />
      <span className="text-lg font-bold tracking-tight text-white">CryptoLegacy</span>
    </div>
    <div className="hidden md:flex gap-10 text-sm font-medium text-gray-400">
      <a href="#protocol" className="hover:text-crypto-purple transition-colors">Protocol</a>
      <a href="#security" className="hover:text-white transition-colors">Security</a>
      <a href="#docs" className="hover:text-white transition-colors">Documentation</a>
    </div>
    <button className="px-6 py-2 rounded-full bg-crypto-purple/10 border border-crypto-purple/30 text-crypto-purple text-xs font-bold uppercase tracking-wider hover:bg-crypto-purple/20 transition-all">
      Access Vault
    </button>
  </nav>
);

const SectionHeader = ({ title, subtitle }) => (
  <div className="text-center mb-16">
    <h2 className="text-3xl font-bold mb-4">{title}</h2>
    <p className="text-gray-500 max-w-lg mx-auto">{subtitle}</p>
  </div>
);

// --- Main App ---

export default function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      const endpoint = isLogin ? 'login' : 'register';
      const res = await axios.post(`http://localhost:8000/auth/${endpoint}`, { email, password });
      alert(isLogin ? "Encrypted Session Initialized" : "Identity Created. Secure your keys.");
      if (res.data.access_token) localStorage.setItem('token', res.data.access_token);
    } catch (err) { alert("Security Breach: Invalid Credentials"); }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-white selection:bg-crypto-purple/30">
      <Navbar />

      {/* Hero & Auth Section (Centered) */}
      <section className="relative min-h-screen flex flex-col items-center justify-center px-6 overflow-hidden">
        {/* Background Ambient Glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-crypto-purple/10 blur-[120px] rounded-full -z-10"></div>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-block px-4 py-1.5 mb-6 rounded-full border border-white/5 bg-white/5 text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">
            Trustless Inheritance Protocol v1.0
          </div>
          <h1 className="text-5xl md:text-6xl font-bold mb-6 tracking-tighter">
            Secure Your <span className="bg-gradient-to-r from-crypto-purple to-crypto-blue bg-clip-text text-transparent">Digital Afterlife</span>
          </h1>
        </motion.div>

        {/* Central Auth Box */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-8 md:p-10 max-w-md w-full relative z-10 border border-white/10 shadow-[0_0_50px_-12px_rgba(139,92,246,0.3)]"
        >
          <div className="flex flex-col items-center mb-8">
            <h2 className="text-xl font-bold">{isLogin ? 'Vault Access' : 'Create Identity'}</h2>
            <p className="text-xs text-gray-500 mt-1">End-to-End Encrypted Authentication</p>
          </div>
          
          <form onSubmit={handleAuth} className="space-y-4">
            <div className="relative group">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-600 group-focus-within:text-crypto-purple transition-colors" />
              <input 
                type="email" 
                placeholder="Identity Email"
                className="input-field !text-sm"
                onChange={(e) => setEmail(e.target.value)} 
              />
            </div>
            <div className="relative group">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-600 group-focus-within:text-crypto-purple transition-colors" />
              <input 
                type="password" 
                placeholder="Security Key"
                className="input-field !text-sm"
                onChange={(e) => setPassword(e.target.value)} 
              />
            </div>

            <button className="w-full neon-button flex items-center justify-center gap-2 mt-6 py-4">
              {isLogin ? 'Initialize Session' : 'Generate Protocol Keys'}
              <ChevronRight className="w-4 h-4" />
            </button>

            <button 
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="w-full text-center text-xs text-gray-500 hover:text-white transition-colors mt-6 uppercase tracking-widest"
            >
              {isLogin ? "Register New Identity" : "Return to Vault"}
            </button>
          </form>
        </motion.div>
      </section>

      {/* Information Sections (Scroll Targets) */}
      <section id="protocol" className="py-24 px-8 border-t border-white/5">
        <SectionHeader 
          title="The Protocol" 
          subtitle="A decentralized architecture designed to prevent asset loss through inactivity triggers and cryptographic verification."
        />
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          <InfoItem icon={Activity} title="Inactivity Trigger" text="User-defined heartbeat checks ensure the protocol only activates during prolonged absence." />
          <InfoItem icon={Users} title="Guardian Multi-Sig" title2="" text="Distributed verification requires a consensus of your trusted guardians to initiate a claim." />
          <InfoItem icon={Fingerprint} title="IPFS Provenance" text="Verification documents are hashed on-chain and stored on decentralized storage." />
        </div>
      </section>

      <section id="security" className="py-24 px-8 bg-white/[0.02]">
        <SectionHeader 
          title="Security Architecture" 
          subtitle="Our open-source smart contracts are the final arbiter of asset distribution, ensuring no central party can touch your funds."
        />
        <div className="max-w-4xl mx-auto glass-card p-12 flex flex-col md:flex-row items-center gap-10">
          <ShieldCheck className="w-20 h-20 text-crypto-blue" />
          <div className="space-y-4">
            <h3 className="text-xl font-bold">Non-Custodial Design</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              CryptoLegacy never stores your private keys. The protocol manages asset permissions through smart contract interaction, allowing you to remain in full control of your wealth until the conditions of your will are met.
            </p>
          </div>
        </div>
      </section>

      {/* Simple Professional Footer */}
      <footer className="py-12 px-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6 text-gray-500 text-xs font-medium">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4" />
          <span>© 2026 CryptoLegacy Protocol. All Rights Reserved.</span>
        </div>
        <div className="flex gap-8 uppercase tracking-widest">
          <a href="#" className="hover:text-white transition-colors">Privacy</a>
          <a href="#" className="hover:text-white transition-colors">Terms</a>
          <a href="#" className="hover:text-white transition-colors">Open Source</a>
        </div>
      </footer>
    </div>
  );
}

const InfoItem = ({ icon: Icon, title, text }) => (
  <div className="p-8 border border-white/5 rounded-3xl bg-white/[0.01]">
    <Icon className="w-8 h-8 text-crypto-purple mb-6" />
    <h4 className="text-lg font-bold mb-3">{title}</h4>
    <p className="text-gray-500 text-sm leading-relaxed">{text}</p>
  </div>
);