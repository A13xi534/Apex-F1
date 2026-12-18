import React, { useState } from 'react';
import { Briefcase, CheckCircle2, Handshake, X, XCircle } from 'lucide-react';
import { formatMoney, getDriverOverall } from '../data/constants';
import { ContractOffer, Driver } from '../types/f1';
import { CountryFlag } from './CountryFlag';

export interface NegotiatedTerms {
  salary: number;
  years: number;
  seatOrRole: 1 | 2;
  signingFee: number;
}

interface ContractNegotiationModalProps {
  mode: 'manager' | 'driver';
  driver?: Driver; // Target driver (Manager mode)
  offer?: ContractOffer; // Incoming team offer (Driver mode)
  teamName: string;
  teamColor: string;
  teamBudget?: number;
  initialSeat?: 1 | 2;
  onAcceptTerms: (terms: NegotiatedTerms) => void;
  onClose: () => void;
}

export const ContractNegotiationModal: React.FC<ContractNegotiationModalProps> = ({
  mode,
  driver,
  offer,
  teamName,
  teamColor,
  teamBudget = 40,
  initialSeat = 2,
  onAcceptTerms,
  onClose,
}) => {
  const baseSalary =
    mode === 'manager' && driver
      ? +(Math.max(1.2, driver.salary)).toFixed(1)
      : +(offer?.salary ?? 3.0).toFixed(1);
  const baseFee =
    mode === 'manager' && driver
      ? +(driver.salary * 0.4 + (driver.teamId ? 3.2 : 0.7)).toFixed(1)
      : 0;

  const [salary, setSalary] = useState<number>(baseSalary);
  const [years, setYears] = useState<number>(offer?.years ?? 2);
  const [seatOrRole, setSeatOrRole] = useState<1 | 2>(
    offer ? (offer.role === 'NUMBER_1' ? 1 : 2) : initialSeat
  );
  const [signingFee, setSigningFee] = useState<number>(baseFee);
  const [patience, setPatience] = useState<number>(100);
  const [feedback, setFeedback] = useState<string>(
    mode === 'manager'
      ? `L’agent de ${driver?.firstName} ${driver?.lastName} est prêt à discuter. Propose un package convaincant !`
      : `Le Team Principal de ${teamName} attend ta contre-proposition.`
  );
  const [status, setStatus] = useState<'OPEN' | 'ACCEPTED' | 'WALKED'>('OPEN');

  const evaluateProposal = () => {
    if (status !== 'OPEN') return;

    if (mode === 'manager' && driver) {
      if (signingFee > teamBudget) {
        setFeedback('Budget insuffisant pour cette prime de signature !');
        return;
      }
      const ovr = getDriverOverall(driver.stats);
      const expectedSal = driver.salary * (driver.teamId ? 1.05 : 0.92);
      const salRatio = salary / Math.max(1, expectedSal);
      const seatBonus = seatOrRole === 1 ? 0.12 : ovr >= 88 ? -0.1 : 0;
      const feeBonus = signingFee >= baseFee * 0.9 ? 0.08 : -0.1;
      const yearAdj = years >= 2 && years <= 3 ? 0.05 : -0.04;

      const score = salRatio + seatBonus + feeBonus + yearAdj;
      if (score >= 0.96) {
        setStatus('ACCEPTED');
        setFeedback(`« Accord conclu ! ${driver.firstName} ${driver.lastName} signe avec ${teamName} ! »`);
      } else {
        const nextPatience = Math.max(0, patience - (score < 0.78 ? 40 : 28));
        setPatience(nextPatience);
        if (nextPatience <= 0) {
          setStatus('WALKED');
          setFeedback(`« Trop éloigné de nos attentes. Les discussions sont rompues pour ce weekend. »`);
        } else {
          const hint =
            salRatio < 0.9
              ? `Il faut monter le salaire autour de $${expectedSal.toFixed(1)}M.`
              : seatOrRole === 2 && ovr >= 88
              ? 'Un pilote de ce calibre veut le baquet #1 ou un salaire plus élevé.'
              : 'Ajoute un léger effort sur la prime de signature ou la durée.';
          setFeedback(`« Offre refusée pour l’instant. ${hint} »`);
        }
      }
    } else if (mode === 'driver' && offer) {
      // Driver asking for more salary / #1 seat from offering team
      const maxSalary = +(offer.salary * 1.32).toFixed(1);
      const roleDemandCost = seatOrRole === 1 && offer.role !== 'NUMBER_1' ? 0.2 : 0;
      const demandRatio = salary / Math.max(1, offer.salary) + roleDemandCost;

      if (demandRatio <= 1.24 && salary <= maxSalary) {
        setStatus('ACCEPTED');
        setFeedback(`« C’est d’accord ! ${teamName} accepte tes conditions ($${salary.toFixed(1)}M/an, ${years} an(s)) ! »`);
      } else {
        const nextPatience = Math.max(0, patience - 34);
        setPatience(nextPatience);
        if (nextPatience <= 0) {
          setStatus('WALKED');
          setFeedback(`« Tes exigences dépassent notre budget. Reviens si tu es prêt à faire un effort. »`);
        } else {
          setFeedback(
            `« C’est trop élevé pour notre plafond. Nous pouvons aller jusqu’à ~$${(offer.salary * 1.2).toFixed(1)}M/an${
              seatOrRole === 1 && offer.role !== 'NUMBER_1' ? ' (ou garde le statut proposé).' : '.'
            } »`
          );
        }
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="my-auto w-full max-w-lg bg-[#11151E] border-2 border-slate-700 rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-2 h-11 rounded-full" style={{ backgroundColor: teamColor }} />
            <div>
              <div className="text-[10px] font-mono-num uppercase text-amber-300 font-bold flex items-center gap-1">
                <Handshake className="w-3.5 h-3.5" /> NÉGOCIATION DE CONTRAT EN DIRECT
              </div>
              <h2 className="font-display font-black text-xl text-white flex items-center gap-2">
                {mode === 'manager' && driver ? (
                  <>
                    <CountryFlag code={driver.flag} size="sm" /> {driver.firstName} {driver.lastName}
                  </>
                ) : (
                  teamName
                )}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Patience Meter */}
        <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3 space-y-1.5">
          <div className="flex justify-between text-xs font-mono-num">
            <span className="text-slate-400">
              {mode === 'manager' ? 'Patience de l’Agent' : 'Patience du Team Principal'}
            </span>
            <span
              className={`font-bold ${
                patience > 60 ? 'text-emerald-400' : patience > 30 ? 'text-amber-300' : 'text-rose-400'
              }`}
            >
              {patience}%
            </span>
          </div>
          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${
                patience > 60 ? 'bg-emerald-400' : patience > 30 ? 'bg-amber-400' : 'bg-rose-500'
              }`}
              style={{ width: `${patience}%` }}
            />
          </div>
        </div>

        {/* Negotiation Sliders */}
        <div className="space-y-3.5 text-xs">
          <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3">
            <div className="flex justify-between mb-1.5">
              <span className="text-slate-300 font-semibold">Salaire Annuel</span>
              <span className="font-mono-num font-black text-emerald-400 text-sm">{formatMoney(salary)} / an</span>
            </div>
            <input
              type="range"
              disabled={status !== 'OPEN'}
              min={Math.max(0.5, +(baseSalary * 0.6).toFixed(1))}
              max={+(baseSalary * 1.65).toFixed(1)}
              step={0.1}
              value={salary}
              onChange={(e) => setSalary(Number(e.target.value))}
              className="w-full accent-[#E10600] cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3 space-y-1.5">
              <div className="text-slate-400">Durée du Contrat</div>
              <div className="grid grid-cols-4 gap-1 font-mono-num">
                {[1, 2, 3, 4].map((y) => (
                  <button
                    key={y}
                    disabled={status !== 'OPEN'}
                    onClick={() => setYears(y)}
                    className={`py-1.5 rounded font-bold cursor-pointer ${
                      years === y ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {y}a
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3 space-y-1.5">
              <div className="text-slate-400">Statut / Baquet</div>
              <div className="grid grid-cols-2 gap-1 font-mono-num">
                {([1, 2] as const).map((s) => (
                  <button
                    key={s}
                    disabled={status !== 'OPEN'}
                    onClick={() => setSeatOrRole(s)}
                    className={`py-1.5 rounded font-bold cursor-pointer ${
                      seatOrRole === s ? 'bg-[#E10600] text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    Pilote #{s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {mode === 'manager' && (
            <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3">
              <div className="flex justify-between mb-1.5">
                <span className="text-slate-300 font-semibold">Prime de Signature / Rachat</span>
                <span className="font-mono-num font-bold text-amber-300">
                  {formatMoney(signingFee)} (Budget: {formatMoney(teamBudget)})
                </span>
              </div>
              <input
                type="range"
                disabled={status !== 'OPEN'}
                min={0}
                max={Math.max(1, +(baseFee * 1.6).toFixed(1))}
                step={0.1}
                value={signingFee}
                onChange={(e) => setSigningFee(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
          )}
        </div>

        {/* Agent Feedback Box */}
        <div
          className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
            status === 'ACCEPTED'
              ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200'
              : status === 'WALKED'
              ? 'bg-rose-500/15 border-rose-500/50 text-rose-200'
              : 'bg-[#090B10] border-slate-800 text-slate-300'
          }`}
        >
          {feedback}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5">
          {status === 'OPEN' && (
            <button
              onClick={evaluateProposal}
              className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-black uppercase text-xs tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <Briefcase className="w-4 h-4" /> Soumettre cette Proposition
            </button>
          )}
          {status === 'ACCEPTED' && (
            <button
              onClick={() => onAcceptTerms({ salary, years, seatOrRole, signingFee })}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-black uppercase text-xs tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" /> Parapher & Officialiser le Contrat !
            </button>
          )}
          {status === 'WALKED' && (
            <button
              onClick={onClose}
              className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-display font-bold uppercase text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <XCircle className="w-4 h-4" /> Fermer la Table des Négociations
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
