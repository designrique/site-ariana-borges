import React from 'react';
import { Star } from 'lucide-react';
import CheckoutButton from './CheckoutButton';
import { PricingOption } from '../types';

const plans: PricingOption[] = [
  {
    title: "Jornada Completa",
    price: "R$698,00",
    features: ["Acesso aos 21 dias completos"],
    recommended: true
  }
];

const Pricing: React.FC = () => {
  return (
    <section className="py-24 bg-white" id="investimento">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="font-serif text-5xl md:text-6xl font-bold leading-tight text-brand-dark mb-6">Investimento em Você</h2>
          <p className="inline-block rounded-2xl bg-brand-lilac/20 px-5 py-4 font-sans text-xl md:text-2xl font-semibold leading-relaxed text-brand-dark">Jornada de 21/12/2026 a 10/01/2027.</p>
        </div>

        <div className="grid gap-8 max-w-lg mx-auto">
          {plans.map((plan, idx) => (
            <div 
              key={idx} 
              className={`relative flex flex-col p-8 rounded-3xl transition-all duration-300 ${plan.recommended ? 'bg-brand-lilac/10 border-2 border-brand-gold shadow-xl scale-105 z-10' : 'bg-gray-50 border border-gray-100 hover:shadow-lg'}`}
            >
              {plan.recommended && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-brand-gold text-white px-4 py-1 rounded-full text-sm font-bold font-sans tracking-wide shadow-md">
                  JORNADA COMPLETA
                </div>
              )}
              
              <h3 className="font-serif text-2xl text-brand-dark mb-2">{plan.title}</h3>
              <div className="my-6">
                <span className="text-4xl font-serif text-brand-gold font-bold">{plan.price}</span>
                {!plan.recommended && <span className="text-gray-400 text-sm ml-2">/ por ciclo</span>}
                {plan.recommended && <span className="text-gray-400 text-sm ml-2">/ total</span>}
              </div>

              <ul className="space-y-4 mb-8 flex-grow">
                {plan.features.map((feature, fIdx) => (
                  <li key={fIdx} className="flex items-start gap-3 text-gray-600 font-sans text-sm">
                    <Star className={`w-4 h-4 mt-1 ${plan.recommended ? 'text-brand-gold fill-brand-gold' : 'text-gray-400'}`} />
                    {feature}
                  </li>
                ))}
              </ul>

              <CheckoutButton className={`w-full py-4 rounded-xl font-bold transition-colors ${plan.recommended ? 'bg-brand-gold text-white hover:bg-yellow-600' : 'bg-white border-2 border-gray-200 text-gray-600 hover:border-brand-gold hover:text-brand-gold'}`}>
                Garantir Minha Vaga
              </CheckoutButton>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Pricing;