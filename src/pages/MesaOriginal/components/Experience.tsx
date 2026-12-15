import React from 'react';
import { CheckCircle2 } from 'lucide-react';

const Experience: React.FC = () => {
  return (
    <section className="py-20 bg-gradient-to-br from-brand-lilac/20 to-white">
      <div className="max-w-5xl mx-auto px-6 flex flex-col md:flex-row gap-12 items-center">
        <div className="flex-1 space-y-8">
          <h2 className="font-serif text-4xl text-brand-dark leading-tight">
            Uma Experiência Única de <br/>
            <span className="text-brand-lilacDark">Acompanhamento Diário</span>
          </h2>
          
          <p className="font-sans text-gray-600 text-lg">
            Sabemos que a consistência é a chave para a mudança energética. Por isso, você não estará sozinho(a).
          </p>

          <ul className="space-y-4">
            {[
              "Gravação exclusiva da sintonização enviada diariamente",
              "Mantém sua vibração elevada durante as 24h",
              "Reforço do processo de quebra de crenças",
              "Acesso vitalício ao conteúdo dos ciclos"
            ].map((item, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <CheckCircle2 className="text-brand-gold shrink-0 mt-1" size={28} />
                <span className="font-sans text-xl md:text-2xl font-semibold text-brand-dark">{item}</span>
              </li>
            ))}
          </ul>
        </div>

      </div>
    </section>
  );
};

export default Experience;