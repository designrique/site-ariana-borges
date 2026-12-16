import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Home from '@/pages/Home';
import MesaDeSalomao from '@/pages/MesaDeSalomao';
import MesaThankYou from '@/pages/MesaOriginal/ThankYou';
import Sobre from '@/pages/Sobre';
import TerapiaIndividual from '@/pages/TerapiaIndividual';
import FormacaoTerapeutas from '@/pages/FormacaoTerapeutas';
import AutoconhecimentoGrupo from '@/pages/AutoconhecimentoGrupo';
import ThetaHealing from '@/pages/ThetaHealing';
import BlogIndex from '@/pages/Blog/BlogIndex';
import BlogPost from '@/pages/Blog/BlogPost';
import ThankYou from '@/components/ThankYou';
import PaymentReturn from '@/pages/PaymentReturn';
import EncontroDeusas from '@/pages/EncontroDeusas';
import ClubeDoLivroMulherMaravilha from '@/pages/ClubeDoLivroMulherMaravilha';
import ThankYouClubeDoLivro from '@/pages/ClubeDoLivroMulherMaravilha/ThankYou';
import DNABasico from '@/pages/DNABasico';
import ThankYouDNABasico from '@/pages/DNABasico/ThankYou';
import DNABasicoSimple from '@/pages/DNABasicoSimple';
import DedoMagnetico from '@/pages/DedoMagnetico';
import Portal5_5 from '@/pages/Portal5_5';
import KundaliniNatal from '@/pages/KundaliniNatal';
import TercaDoReiki from '@/pages/TercaDoReiki';
import ThankYouPortal5_5 from '@/pages/Portal5_5/ThankYou';
import LinkInBio from '@/pages/LinkInBio';
import PoliticaPrivacidade from '@/pages/PoliticaPrivacidade';
import TermosDeUso from '@/pages/TermosDeUso';
import Footer from '@/components/Footer';
import CookieConsent from '@/components/CookieConsent';

import { WhatsAppProvider, WhatsAppFloatingWidget, useWhatsApp } from '@/components/WhatsAppButton';
import { HambergerMenu, CloseSquare, ArrowDown2 } from 'iconsax-react';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      refetchOnWindowFocus: false,
    },
  },
});

const NavBar = () => {
  const { openPopup } = useWhatsApp();
  const [isOpen, setIsOpen] = React.useState(false);
  const [isScrolled, setIsScrolled] = React.useState(false);
  const [servicesOpen, setServicesOpen] = React.useState(false);

  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={`fixed top-0 w-full z-40 bg-white/80 backdrop-blur-md border-b border-gray-100 h-28 flex items-center transition-all duration-300 ${isScrolled ? 'shadow-md shadow-brand-lilac/10' : ''}`}>
      <div className="max-w-6xl mx-auto px-6 w-full flex justify-between items-center">
        <Link to="/" className="font-serif font-bold text-xl tracking-wider text-brand-dark hover:text-brand-gold transition-colors cursor-pointer">
          <img src="/ariana-borges-logo.png" alt="Instituto Ariana Borges" className="h-24 w-auto" />
        </Link>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden text-brand-dark"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <CloseSquare variant="Linear" color="currentColor" /> : <HambergerMenu variant="Linear" color="currentColor" />}
        </button>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center gap-6">
          {/* Services Dropdown */}
          <div className="relative group">
            <button className="font-sans text-brand-dark hover:text-brand-gold transition-colors font-medium flex items-center gap-1">
              Serviços
              <ArrowDown2 size={16} variant="Linear" color="currentColor" className="group-hover:rotate-180 transition-transform duration-200" />
            </button>
            <div className="absolute top-full left-0 pt-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
              <div className="bg-white rounded-xl shadow-xl border border-gray-100 py-2 min-w-[220px]">
                <Link to="/terapia-individual" className="block px-4 py-2 font-sans text-brand-dark hover:bg-brand-lilac/10 hover:text-brand-gold transition-colors">
                  Terapia Individual
                </Link>
                <Link to="/formacao-de-terapeutas" className="block px-4 py-2 font-sans text-brand-dark hover:bg-brand-lilac/10 hover:text-brand-gold transition-colors">
                  Formação de Terapeutas
                </Link>
                <Link to="/autoconhecimento-em-grupo" className="block px-4 py-2 font-sans text-brand-dark hover:bg-brand-lilac/10 hover:text-brand-gold transition-colors">
                  Autoconhecimento em Grupo
                </Link>
                <Link to="/thetahealing" className="block px-4 py-2 font-sans text-brand-dark hover:bg-brand-lilac/10 hover:text-brand-gold transition-colors">
                  ThetaHealing®
                </Link>
              </div>
            </div>
          </div>
          <Link to="/sobre" className="font-sans text-brand-dark hover:text-brand-gold transition-colors font-medium">Sobre</Link>
          <Link to="/blog" className="font-sans text-brand-dark hover:text-brand-gold transition-colors font-medium">Blog</Link>
          <button
            onClick={openPopup}
            className="bg-brand-dark text-white font-sans px-5 py-2 rounded-full text-xs font-bold hover:bg-brand-gold hover:scale-105 transition-all duration-300 shadow-md hover:shadow-lg"
          >
            Marque um Atendimento
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      <div
        className={`fixed inset-0 bg-black/75 z-40 transition-opacity duration-300 md:hidden ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        onClick={() => setIsOpen(false)}
      />

      {/* Mobile Menu Sidebar */}
      <div
        className={`fixed top-0 left-0 h-screen w-[280px] bg-white z-50 shadow-2xl transform transition-transform duration-300 ease-in-out md:hidden ${isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        style={{ backgroundColor: '#ffffff' }}
      >
        <div className="p-6 flex flex-col h-full bg-white relative z-[60] overflow-y-auto">
          <div className="flex justify-end items-center mb-8">
            <button
              onClick={() => setIsOpen(false)}
              className="text-gray-500 hover:text-brand-gold transition-colors"
            >
              <CloseSquare size={24} variant="Linear" color="currentColor" />
            </button>
          </div>

          <div className="flex flex-col gap-4">
            <Link
              to="/"
              onClick={() => setIsOpen(false)}
              className="font-sans text-brand-dark hover:text-brand-gold font-medium text-lg border-b border-gray-100 pb-2"
            >
              Home
            </Link>

            {/* Mobile Services Accordion */}
            <div className="border-b border-gray-100 pb-2">
              <button
                onClick={() => setServicesOpen(!servicesOpen)}
                className="font-sans text-brand-dark hover:text-brand-gold font-medium text-lg flex items-center justify-between w-full"
              >
                Serviços
                <ArrowDown2 size={18} variant="Linear" color="currentColor" className={`transition-transform duration-200 ${servicesOpen ? 'rotate-180' : ''}`} />
              </button>
              <div className={`overflow-hidden transition-all duration-300 ${servicesOpen ? 'max-h-60 mt-3' : 'max-h-0'}`}>
                <div className="flex flex-col gap-2 pl-4">
                  <Link
                    to="/terapia-individual"
                    onClick={() => setIsOpen(false)}
                    className="font-sans text-gray-600 hover:text-brand-gold text-sm py-1"
                  >
                    Terapia Individual
                  </Link>
                  <Link
                    to="/formacao-de-terapeutas"
                    onClick={() => setIsOpen(false)}
                    className="font-sans text-gray-600 hover:text-brand-gold text-sm py-1"
                  >
                    Formação de Terapeutas
                  </Link>
                  <Link
                    to="/autoconhecimento-em-grupo"
                    onClick={() => setIsOpen(false)}
                    className="font-sans text-gray-600 hover:text-brand-gold text-sm py-1"
                  >
                    Autoconhecimento em Grupo
                  </Link>
                  <Link
                    to="/thetahealing"
                    onClick={() => setIsOpen(false)}
                    className="font-sans text-gray-600 hover:text-brand-gold text-sm py-1"
                  >
                    ThetaHealing®
                  </Link>
                </div>
              </div>
            </div>

            <Link
              to="/sobre"
              onClick={() => setIsOpen(false)}
              className="font-sans text-brand-dark hover:text-brand-gold font-medium text-lg border-b border-gray-100 pb-2"
            >
              Sobre
            </Link>
            <Link
              to="/blog"
              onClick={() => setIsOpen(false)}
              className="font-sans text-brand-dark hover:text-brand-gold font-medium text-lg border-b border-gray-100 pb-2"
            >
              Blog
            </Link>

            <button
              onClick={() => {
                openPopup();
                setIsOpen(false);
              }}
              className="mt-4 bg-brand-dark text-white font-sans px-5 py-3 rounded-full font-bold hover:bg-brand-gold transition-all duration-300 shadow-md text-center"
            >
              Marque um Atendimento
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

const hostname = window.location.hostname;
const isDNASubdomain = hostname === 'dnabasico.arianaborges.com';
const isDeusasSubdomain = hostname === 'encontrodeusas.arianaborges.com';
const isClubeSubdomain = hostname === 'clubelivromulhermaravilha.arianaborges.com'
  || new URLSearchParams(window.location.search).get('_testClube') === '1';
const isPortal5_5Subdomain = hostname === 'portal.arianaborges.com'
  || new URLSearchParams(window.location.search).get('_testPortal') === '1';
const isDedoMagneticoSubdomain = hostname === 'dedomagnetico.arianaborges.com'
  || new URLSearchParams(window.location.search).get('_testDedo') === '1';

function getRootPage() {
  if (isDNASubdomain) return <DNABasico />;
  if (isDeusasSubdomain) return <EncontroDeusas />;
  if (isClubeSubdomain) return <ClubeDoLivroMulherMaravilha />;
  if (isPortal5_5Subdomain) return <Portal5_5 />;
  if (isDedoMagneticoSubdomain) return <DedoMagnetico />;
  return <Home />;
}

const MainContent = () => {
  const location = window.location;
  const isLandingPage = isDNASubdomain || isDeusasSubdomain || isClubeSubdomain || isPortal5_5Subdomain || isDedoMagneticoSubdomain || location.pathname === '/encontro-das-deusas' || location.pathname === '/clube-livro-mulher-maravilha' || location.pathname === '/portal-5-5' || location.pathname === '/dedo-magnetico' || location.pathname === '/kundalini-natal' || location.pathname === '/kundalininatal' || location.pathname === '/terca-do-reiki' || location.pathname === '/tercadoreiki' || location.pathname === '/bio' || location.pathname === '/links';

  return (
    <div className="min-h-screen bg-brand-beige overflow-x-hidden selection:bg-brand-lilac selection:text-brand-dark font-sans">
      {!isLandingPage && <NavBar />}
      <div className={isLandingPage ? "" : "pt-28"}>
        <Routes>
          <Route path="/" element={getRootPage()} />
          <Route path="/mesa-de-salomao" element={<MesaDeSalomao />} />
          <Route path="/mesa-de-salomao/obrigado" element={<MesaThankYou />} />
          <Route path="/sobre" element={<Sobre />} />
          <Route path="/quem-sou" element={<Sobre />} />
          <Route path="/terapia-individual" element={<TerapiaIndividual />} />
          <Route path="/formacao-de-terapeutas" element={<FormacaoTerapeutas />} />
          <Route path="/autoconhecimento-em-grupo" element={<AutoconhecimentoGrupo />} />
          <Route path="/thetahealing" element={<ThetaHealing />} />
          <Route path="/dna-basico" element={<DNABasico />} />
          <Route path="/dna-basico-simple" element={<DNABasicoSimple />} />
          <Route path="/blog" element={<BlogIndex />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/obrigado" element={
            isPortal5_5Subdomain ? <ThankYouPortal5_5 />
            : isClubeSubdomain ? <ThankYouClubeDoLivro />
            : (isDNASubdomain || new URLSearchParams(window.location.search).get('_testDNA') === '1') ? <ThankYouDNABasico />
            : <ThankYou />
          } />
          <Route path="/payment-return" element={<PaymentReturn />} />
          <Route path="/encontro-das-deusas" element={<EncontroDeusas />} />
          <Route path="/clube-livro-mulher-maravilha" element={<ClubeDoLivroMulherMaravilha />} />
          <Route path="/clubelivromulhermaravilha" element={<ClubeDoLivroMulherMaravilha />} />
          <Route path="/portal-5-5" element={<Portal5_5 />} />
          <Route path="/portal" element={<Portal5_5 />} />
          <Route path="/dedo-magnetico" element={<DedoMagnetico />} />
          <Route path="/dedomagnetico" element={<DedoMagnetico />} />
          <Route path="/kundalini-natal" element={<KundaliniNatal />} />
          <Route path="/kundalininatal" element={<KundaliniNatal />} />
          <Route path="/terca-do-reiki" element={<TercaDoReiki />} />
          <Route path="/tercadoreiki" element={<TercaDoReiki />} />
          <Route path="/bio" element={<LinkInBio />} />
          <Route path="/links" element={<LinkInBio />} />
          <Route path="/privacidade" element={<PoliticaPrivacidade />} />
          <Route path="/termos" element={<TermosDeUso />} />
        </Routes>
      </div>
      <Footer />
      {!isLandingPage && <WhatsAppFloatingWidget />}
      <CookieConsent />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <HelmetProvider>
        <WhatsAppProvider>
          <Router>
            <MainContent />
          </Router>
        </WhatsAppProvider>
      </HelmetProvider>
    </QueryClientProvider>
  );
};

export default App;
