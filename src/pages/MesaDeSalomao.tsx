import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Hero from './MesaOriginal/components/Hero';
import CheckoutButton from './MesaOriginal/components/CheckoutButton';
import Authority from './MesaOriginal/components/Authority';
import Cycles from './MesaOriginal/components/Cycles';
import Experience from './MesaOriginal/components/Experience';
import Pricing from './MesaOriginal/components/Pricing';
import ScrollReveal from './MesaOriginal/components/ScrollReveal';

// ponytail: restore the historical sections; reuse the site's nav, footer and chat.
const MesaDeSalomao: React.FC = () => {
    const isPreview = !['arianaborges.com', 'www.arianaborges.com', 'mesa.arianaborges.com'].includes(window.location.hostname);
    React.useLayoutEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }, []);

    return (
        <div className="min-h-screen bg-brand-beige overflow-x-hidden selection:bg-brand-lilac selection:text-brand-dark">
            <Helmet>
                <title>{`Mesa de Salomão | 21 dias com Ariana Borges${isPreview ? ' | Prévia histórica' : ''}`}</title>
                <meta name="robots" content={isPreview ? 'noindex, nofollow' : 'index, follow'} />
                <meta name="description" content="Uma jornada de 21 dias de autoconhecimento e expansão com Ariana Borges, com acompanhamento diário. De 21/12/2026 a 10/01/2027." />
                <link rel="canonical" href="https://arianaborges.com/mesa-de-salomao" />
                <meta property="og:type" content="website" />
                <meta property="og:url" content="https://arianaborges.com/mesa-de-salomao" />
                <meta property="og:site_name" content="Instituto Ariana Borges" />
                <meta property="og:title" content="Mesa de Salomão | 21 dias com Ariana Borges" />
                <meta property="og:description" content="Uma jornada de 21 dias de autoconhecimento e expansão com Ariana Borges, com acompanhamento diário. De 21/12/2026 a 10/01/2027." />
                <meta property="og:image" content="https://arianaborges.com/og-mesa-de-salomao.jpg" />
                <meta property="og:image:secure_url" content="https://arianaborges.com/og-mesa-de-salomao.jpg" />
                <meta property="og:image:type" content="image/jpeg" />
                <meta property="og:image:alt" content="Mesa de Salomão, 21 dias com Ariana Borges. De 21/12/2026 a 10/01/2027, com a mandala dourada da jornada." />
                <meta property="og:image:width" content="1200" />
                <meta property="og:image:height" content="630" />
                <meta property="og:locale" content="pt_BR" />
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:url" content="https://arianaborges.com/mesa-de-salomao" />
                <meta name="twitter:title" content="Mesa de Salomão | 21 dias com Ariana Borges" />
                <meta name="twitter:description" content="Uma jornada de 21 dias de autoconhecimento e expansão com Ariana Borges, com acompanhamento diário. De 21/12/2026 a 10/01/2027." />
                <meta name="twitter:image" content="https://arianaborges.com/og-mesa-de-salomao.jpg" />
                <meta name="twitter:image:alt" content="Mesa de Salomão, 21 dias com Ariana Borges. De 21/12/2026 a 10/01/2027, com a mandala dourada da jornada." />
            </Helmet>
            {isPreview && <aside role="status" className="border-b border-amber-300 bg-amber-50 px-6 py-4 font-sans text-base text-brand-dark">
                <strong>Prévia histórica, ainda não publicada.</strong> Layout recuperado do commit ebb417e, com valor e período atualizados para esta edição. Imagens e conteúdo complementar ainda estão em validação. Integração de pagamento em validação; o checkout depende da habilitação do servidor. Não efetue pagamentos durante a revisão.
                {' '}<Link to="/" className="underline">Voltar para a home</Link>
            </aside>}
            <Hero />
            <ScrollReveal><Authority /></ScrollReveal>
            <ScrollReveal delay={100}><Cycles /></ScrollReveal>
            <ScrollReveal><Experience /></ScrollReveal>
            <ScrollReveal delay={100}><Pricing /></ScrollReveal>
            <ScrollReveal>
                <section className="py-24 bg-brand-lilac/30 text-center relative overflow-hidden">
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-white/40 rounded-full blur-3xl -z-10"></div>
                    <div className="max-w-4xl mx-auto px-6">
                        <h2 className="font-serif text-4xl md:text-5xl text-brand-dark mb-6">Este é o momento de libertar-se e expandir sua vida</h2>
                        <p className="font-sans text-gray-600 text-lg mb-10">Não deixe para depois a transformação que você pode iniciar agora.</p>
                        <CheckoutButton className="bg-brand-lilacDark hover:bg-brand-gold text-white font-sans font-bold py-5 px-10 rounded-full shadow-xl hover:shadow-2xl transition-all duration-300 text-lg transform hover:-translate-y-1 hover:scale-105">Garanta sua vaga na Mesa de Salomão</CheckoutButton>
                    </div>
                </section>
            </ScrollReveal>
        </div>
    );
};

export default MesaDeSalomao;
