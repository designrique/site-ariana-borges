import React from 'react';
import { Shield, Sun, Calendar } from 'lucide-react';

const cycles = [
  {
    name: "Quebra de Maldição",
    objective: "Limpeza profunda de bloqueios, traumas e padrões ancestrais.",
    icon: 'shield'
  },
  {
    name: "Abre Caminho",
    objective: "Ativação de prosperidade, novas oportunidades e magnetismo.",
    icon: 'sun'
  }
];

const Cycles: React.FC = () => {
  return (
    <section className="py-24 bg-brand-beige">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="font-serif text-4xl text-brand-dark mb-4">A Estrutura da Transformação</h2>
          <p className="font-sans text-gray-600 max-w-2xl mx-auto">
            A jornada acontece de 21/12/2026 a 10/01/2027, totalizando 21 dias de imersão espiritual.
            Os temas trabalhados são Quebra de Maldição e Abre Caminho.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {cycles.map((cycle, index) => (
            <div 
              key={index} 
              className={`relative bg-white p-10 rounded-3xl shadow-lg border-t-4 transition-transform hover:-translate-y-2 ${index === 0 ? 'border-gray-400' : 'border-brand-gold'}`}
            >
              <div className="absolute top-6 right-6 text-brand-gold/20">
                {cycle.icon === 'shield' ? <Shield size={80} /> : <Sun size={80} />}
              </div>
              
              <div className="relative z-10">
                <div className="inline-block p-3 rounded-full bg-brand-beige mb-6 text-brand-dark">
                  {cycle.icon === 'shield' ? <Shield size={24} /> : <Sun size={24} />}
                </div>
                
                <h3 className="font-serif text-3xl mb-2 text-brand-dark">{cycle.name}</h3>
                <div className="flex items-center gap-2 text-brand-lilacDark font-bold font-sans mb-4 uppercase tracking-wide text-sm">
                  <Calendar size={14} />
                  Durante a jornada
                </div>
                
                <p className="font-sans text-gray-600 text-lg">
                  {cycle.objective}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
           <div className="inline-flex flex-col items-center rounded-3xl border-2 border-brand-gold bg-white px-10 py-8 shadow-lg">
              <span className="font-serif text-7xl md:text-8xl font-bold leading-none text-brand-dark mb-3">21</span>
              <span className="font-sans text-brand-dark font-bold uppercase tracking-widest text-base md:text-lg">Dias Totais</span>
           </div>
        </div>
      </div>
    </section>
  );
};

export default Cycles;