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
                <title>{`Mesa de Salomão - Jornada de 21 Dias${isPreview ? ' | Prévia histórica' : ''}`}</title>
                <meta name="robots" content={isPreview ? 'noindex, nofollow' : 'index, follow'} />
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
