import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';

const MesaDeSalomao: React.FC = () => {
    React.useLayoutEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }, []);

    return (
    <div className="bg-brand-beige text-brand-dark">
        <Helmet>
            <title>Mesa de Salomão - Libertação de Maldições | Instituto Ariana Borges</title>
        </Helmet>
        <article className="mx-auto max-w-6xl px-6 py-12 md:py-20">
            <div className="grid items-start gap-10 md:grid-cols-2 md:gap-16">
                <div>
                    <p className="mb-4 font-sans text-base font-bold text-brand-lilacDark">Mesa de Salomão - Libertação de Maldições</p>
                    <h1 className="mb-8 font-serif text-4xl leading-tight md:text-5xl">Sente que a sua vida foi &quot;amarrada&quot;?</h1>
                    <div className="space-y-5 font-sans text-base leading-relaxed md:text-lg">
                        <p>Olá, Alma em Evolução,</p>
                        <p>Você sente que, por mais que se esforce, existe uma barreira invisível travando os seus passos?</p>
                        <p>Muitas pessoas vivem sob o peso de maldições instaladas, inveja acumulada ou laços espirituais que impedem qualquer tentativa de evolução. É o ciclo exaustivo de &quot;nadar para morrer na praia&quot;.</p>
                        <p>Se as portas se fecham sem explicação, isso não é falta de sorte. É um bloqueio frequencial que exige uma intervenção profunda.</p>
                        <p>A Mesa de Salomão utiliza a sabedoria ancestral e a geometria sagrada para realizar uma limpeza de quebra de maldição, atuando em:</p>
                        <ul className="list-disc space-y-2 pl-6">
                            <li>Dissolução de pragas e demandas espirituais;</li>
                            <li>Quebra de padrões de escassez hereditária;</li>
                            <li>Abertura total de caminhos profissionais e pessoais.</li>
                        </ul>
                        <p>Você não nasceu para carregar fardos que não são seus. A abundância é o seu estado natural.</p>
                    </div>
                    <Link to="/" className="mt-10 inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand-lilacDark px-7 py-3 font-sans font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-dark">Voltar para a home</Link>
                </div>
                <img src="/mesa-de-salomao.png" alt="Imagem da Mesa de Salomão" className="h-auto w-full rounded-2xl" />
            </div>
        </article>
    </div>
    );
};

export default MesaDeSalomao;
