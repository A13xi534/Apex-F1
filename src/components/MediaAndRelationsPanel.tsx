import React, { useState } from 'react';
import {
  Award,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  Flame,
  Heart,
  HeartHandshake,
  Lock,
  MailWarning,
  Megaphone,
  MessageCircle,
  MessageSquareWarning,
  Mic,
  Newspaper,
  Repeat2,
  Send,
  ShieldCheck,
  Swords,
} from 'lucide-react';
import { formatMoney } from '../data/constants';
import { PlayerSocialPostType } from '../engine/mediaEngine';
import { CareerState } from '../types/f1';
import { CountryFlag } from './CountryFlag';

interface MediaAndRelationsPanelProps {
  state: CareerState;
  onAnswerInterview: (optionId: string) => void;
  onResolveEvent: (optionId: string) => void;
  onResolveRivalConf: (optionId: string) => void;
  onRespondRumor: (rumorId: string, optionId: string) => void;
  onSignTeamSponsor: (offerId: string, slotIdx: 0 | 1) => void;
  onSignPersonalSponsor: (sponsorId: string) => void;
  onPublishSocialPost: (postType: PlayerSocialPostType) => void;
}

const TAG_STYLE: Record<string, string> = {
  UNE: 'bg-[#E10600]/20 text-[#FF4D4D] border-[#E10600]/40',
  INTERVIEW: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  MERCATO: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
  ANALYSE: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  TECHNIQUE: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  SPRINT: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  LIFESTYLE: 'bg-pink-500/20 text-pink-300 border-pink-500/40',
};

function getRelationStatus(score: number): { label: string; cls: string } {
  if (score >= 80) return { label: 'Allié / Solide', cls: 'text-emerald-400 bg-emerald-500/15' };
  if (score >= 60) return { label: 'Positif', cls: 'text-sky-300 bg-sky-500/15' };
  if (score >= 42) return { label: 'Tendu', cls: 'text-amber-300 bg-amber-500/15' };
  return { label: 'Crise !', cls: 'text-rose-400 bg-rose-500/20' };
}

export const MediaAndRelationsPanel: React.FC<MediaAndRelationsPanelProps> = ({
  state,
  onAnswerInterview,
  onResolveEvent,
  onResolveRivalConf,
  onRespondRumor,
  onSignTeamSponsor,
  onSignPersonalSponsor,
  onPublishSocialPost,
}) => {
  const [subTab, setSubTab] = useState<'FEED' | 'SOCIAL' | 'RUMORS' | 'SPONSORS'>('FEED');
  const [sponsorSlot, setSponsorSlot] = useState<0 | 1>(0);
  const postedThisRound = state.lastSocialPostRound === state.currentRound;

  const rel = state.relations;
  const interview = state.pendingInterview;
  const evt = state.pendingEvent;
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const playerDriver = state.playerDriverId
    ? state.drivers.find((d) => d.id === state.playerDriverId) ?? null
    : null;
  const teammate = state.drivers.find(
    (d) => d.teamId === team.id && d.id !== state.playerDriverId
  );
  const teamDrivers = state.drivers
    .filter((d) => d.teamId === team.id)
    .sort((a, b) => (a.seat ?? 9) - (b.seat ?? 9));
  const rivalDriver = state.rivalry
    ? state.drivers.find((d) => d.id === state.rivalry!.rivalDriverId)
    : null;
  const rivalTeam = rivalDriver ? state.teams.find((t) => t.id === rivalDriver.teamId) : null;

  const openRumorsCount = state.rumors.filter((r) => !r.responded).length;
  const activePersonalCount = state.personalSponsors.filter((p) => p.active).length;

  return (
    <div className="space-y-6">
      {/* FACE-À-FACE RIVAL PRESS CONFERENCE */}
      {state.rivalPressConference && (
        <div className="bg-gradient-to-br from-[#24131E] via-[#141724] to-[#0E111A] border-2 border-rose-500 rounded-2xl p-5 space-y-4 shadow-xl shadow-rose-950/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center animate-pulse">
                <Swords className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-mono-num uppercase text-rose-300 font-bold">
                  CONFÉRENCE FIA FACE-À-FACE • {state.rivalPressConference.outlet}
                </div>
                <h3 className="font-display font-black text-lg text-white">
                  Clash en Direct avec {state.rivalPressConference.rivalName} ({state.rivalPressConference.rivalTeam})
                </h3>
              </div>
            </div>
            <span className="text-[11px] font-mono-num px-2.5 py-1 rounded bg-rose-500/20 text-rose-200 border border-rose-500/40 font-bold">
              AVANT {state.rivalPressConference.gpName.toUpperCase()}
            </span>
          </div>

          <blockquote className="text-sm sm:text-base font-semibold text-white bg-[#090B10]/85 border-l-4 border-rose-500 px-4 py-3 rounded-r-xl leading-relaxed">
            <span className="text-xs font-mono-num uppercase text-rose-400 block mb-1">
              {state.rivalPressConference.rivalName} au micro :
            </span>
            {state.rivalPressConference.rivalQuote}
          </blockquote>

          <div className="grid md:grid-cols-3 gap-3">
            {state.rivalPressConference.options.map((opt) => (
              <button
                key={opt.id}
                onClick={() => onResolveRivalConf(opt.id)}
                className="text-left bg-[#0B0E15] hover:bg-[#1E1624] border border-slate-700 hover:border-rose-400 rounded-xl p-3.5 transition-all cursor-pointer flex flex-col justify-between gap-2.5"
              >
                <div>
                  <span className="inline-block text-[10px] font-mono-num uppercase font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 mb-1.5">
                    {opt.toneLabel}
                  </span>
                  <p className="text-xs text-slate-200 leading-relaxed">{opt.text}</p>
                </div>
                <div className="text-[11px] font-mono-num text-emerald-400 pt-2 border-t border-slate-800/80">
                  {opt.effectsSummary}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Pending Paddock Dilemma Card */}
      {evt && (
        <div className="bg-gradient-to-br from-[#1B1A26] to-[#0E121B] border-2 border-amber-400/70 rounded-2xl p-5 space-y-4 shadow-xl shadow-amber-950/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center">
                <MailWarning className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-mono-num uppercase text-amber-300 font-bold">
                  ÉVÉNEMENT PADDOCK • DÉCISION REQUISE ({evt.category})
                </div>
                <h3 className="font-display font-black text-lg text-white">{evt.title}</h3>
              </div>
            </div>
            <span className="text-[11px] font-mono-num px-2.5 py-1 rounded bg-slate-800 text-slate-300">
              Manche #{evt.round}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed bg-[#090B10]/70 p-3.5 rounded-xl border border-slate-800">
            {evt.body}
          </p>

          <div className="grid md:grid-cols-2 gap-3">
            {evt.options.map((opt) => (
              <button
                key={opt.id}
                onClick={() => onResolveEvent(opt.id)}
                className="text-left bg-[#0B0E15] hover:bg-[#1A2132] border border-slate-700 hover:border-amber-400 rounded-xl p-3.5 transition-all cursor-pointer flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="font-display font-bold text-sm text-white">{opt.label}</div>
                  <p className="text-xs text-slate-400 mt-1">{opt.description}</p>
                </div>
                <div className="text-[11px] font-mono-num text-emerald-400 pt-2 border-t border-slate-800/80">
                  {opt.effectsSummary}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Live Pending Interview Card (2-Question Press Conference!) */}
      {interview && (
        <div className="bg-gradient-to-br from-[#161B28] to-[#0E121B] border-2 border-[#E10600]/70 rounded-2xl p-5 space-y-4 shadow-xl shadow-red-950/25">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#E10600] text-white flex items-center justify-center animate-pulse">
                <Mic className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-mono-num uppercase text-[#FF4D4D] font-bold">
                  CONFÉRENCE DE PRESSE EN DIRECT • {interview.outlet}
                </div>
                <div className="text-xs text-slate-400">
                  Journaliste : <strong className="text-white">{interview.journalist}</strong>
                  {interview.followUp ? ' • Question 1 / 2' : ' • Question Finale'}
                </div>
              </div>
            </div>
            <span className="text-[11px] font-mono-num font-bold px-2.5 py-1 rounded bg-slate-800 text-amber-300 border border-slate-700">
              {interview.contextBadge}
            </span>
          </div>

          <blockquote className="text-base font-semibold text-white bg-[#090B10]/80 border-l-4 border-[#E10600] px-4 py-3 rounded-r-xl leading-relaxed">
            « {interview.question} »
          </blockquote>

          <div className="grid md:grid-cols-2 gap-3">
            {interview.options.map((opt) => (
              <button
                key={opt.id}
                onClick={() => onAnswerInterview(opt.id)}
                className="text-left bg-[#0B0E15] hover:bg-[#192030] border border-slate-700/80 hover:border-white rounded-xl p-3.5 transition-all cursor-pointer flex flex-col justify-between gap-2.5"
              >
                <div>
                  <span className="inline-block text-[10px] font-mono-num uppercase font-bold px-2 py-0.5 rounded bg-slate-800 text-sky-300 mb-1.5">
                    {opt.toneLabel}
                  </span>
                  <p className="text-xs text-slate-200 leading-relaxed">{opt.text}</p>
                </div>
                <div className="text-[11px] font-mono-num text-emerald-400 pt-2 border-t border-slate-800/80">
                  {opt.effectsSummary}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Carnet Relationnel Nominatif (5 Key Relationships including Race Engineer!) */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          {
            label: 'Ingénieur de Course',
            person: team.staff.raceEngineer?.name ?? `Ingénieur ${team.shortName}`,
            val: rel.engineerRelation,
            icon: ShieldCheck,
            color: 'from-cyan-400 to-emerald-400',
            hint: 'Débloque les zones vertes Setup (≥68)',
          },
          {
            label: 'Presse & Hype Fans',
            person: 'Médias F1 / Public',
            val: rel.fanHype,
            icon: Megaphone,
            color: 'from-[#E10600] to-amber-400',
            hint: 'Débloque les plus gros sponsors',
          },
          {
            label: state.mode === 'driver' ? 'Direction Écurie' : 'Conseil d’Admin.',
            person: team.staff.technicalDirector.name,
            val: rel.teamTrust,
            icon: ShieldCheck,
            color: 'from-sky-500 to-indigo-400',
            hint: 'Confiance direction & sécurité',
          },
          {
            label: state.mode === 'driver' ? 'Relation Coéquipier' : 'Harmonie Pilotes',
            person:
              state.mode === 'driver'
                ? teammate
                  ? `${teammate.firstName} ${teammate.lastName}`
                  : 'Coéquipier'
                : teamDrivers.map((d) => d.code).join(' / '),
            val: rel.teammateRelation,
            icon: HeartHandshake,
            color: 'from-emerald-500 to-teal-300',
            hint: 'Consignes & ambiance garage',
          },
          {
            label: 'Relations Sponsors',
            person:
              state.mode === 'manager'
                ? team.sponsors[0]?.name ?? 'Partenaires'
                : `${activePersonalCount}/2 Sponsor(s) Casque`,
            val: rel.sponsorRating,
            icon: Award,
            color: 'from-amber-500 to-yellow-300',
            hint: 'Multiplicateur cash partenaires',
          },
        ].map((g) => {
          const Ic = g.icon;
          const st = getRelationStatus(g.val);
          return (
            <div key={g.label} className="bg-[#11151E] border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Ic className="w-3.5 h-3.5 text-slate-400" /> {g.label}
                  </span>
                  <div className="text-[11px] text-slate-400 mt-0.5 truncate">{g.person}</div>
                </div>
                <span className="font-mono-num text-lg font-black text-white">{g.val}</span>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                <div className={`h-full bg-gradient-to-r ${g.color}`} style={{ width: `${g.val}%` }} />
              </div>
              <div className="flex items-center justify-between gap-1 text-[10px]">
                <span className="text-slate-400 truncate">{g.hint}</span>
                <span className={`font-mono-num font-bold px-1.5 py-0.5 rounded shrink-0 ${st.cls}`}>
                  {st.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sub-navigation: Presse / Paddock Social / Rumeurs / Marché Sponsors */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap bg-[#11151E] p-1 rounded-xl border border-slate-800 text-xs gap-1">
          <button
            onClick={() => setSubTab('FEED')}
            className={`px-3.5 py-2 rounded-lg font-bold cursor-pointer flex items-center gap-1.5 ${
              subTab === 'FEED' ? 'bg-[#E10600] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Newspaper className="w-3.5 h-3.5" /> Presse & Rivalité
          </button>
          <button
            onClick={() => setSubTab('SOCIAL')}
            className={`px-3.5 py-2 rounded-lg font-bold cursor-pointer flex items-center gap-1.5 ${
              subTab === 'SOCIAL' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" /> Paddock Social (X)
            {!postedThisRound && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-mono-num text-[9px]">
                POST
              </span>
            )}
          </button>
          <button
            onClick={() => setSubTab('RUMORS')}
            className={`px-3.5 py-2 rounded-lg font-bold cursor-pointer flex items-center gap-1.5 ${
              subTab === 'RUMORS' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <MessageSquareWarning className="w-3.5 h-3.5" /> Rumeurs Paddock
            {openRumorsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-mono-num text-[10px]">
                {openRumorsCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setSubTab('SPONSORS')}
            className={`px-3.5 py-2 rounded-lg font-bold cursor-pointer flex items-center gap-1.5 ${
              subTab === 'SPONSORS' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />{' '}
            {state.mode === 'manager' ? 'Marché Sponsors' : 'Sponsors Casque'}
          </button>
        </div>
      </div>

      {/* TAB 1: RIVALRY + PRESS KIOSK */}
      {subTab === 'FEED' && (
        <div className="space-y-5">
          {state.rivalry && rivalDriver && (
            <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-[#E10600]/15 border border-[#E10600]/40 text-[#E10600] flex items-center justify-center">
                  <Swords className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-[10px] font-mono-num uppercase text-[#FF4D4D] font-bold">
                    RIVALITÉ ACTIVE • OBJECTIF BONUS (+65 XP / +3 HYPE)
                  </div>
                  <div className="font-display font-black text-lg text-white flex items-center gap-2 flex-wrap">
                    <span>Duel face à</span>
                    <CountryFlag code={rivalDriver.flag} size="sm" />
                    <span>{rivalDriver.firstName} {rivalDriver.lastName}</span>
                    <span className="text-xs font-normal text-slate-400">
                      ({rivalTeam?.shortName ?? 'Rival'})
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">{state.rivalry.objectiveText}</div>
                </div>
              </div>

              <div className="flex items-center gap-4 font-mono-num">
                <div className="bg-[#0B0E15] border border-slate-800 rounded-xl px-4 py-2 text-center">
                  <div className="text-[10px] text-slate-400">SCORE H2H</div>
                  <div className="text-xl font-black text-white">
                    <span className="text-emerald-400">{state.rivalry.playerWins}</span> -{' '}
                    <span className="text-rose-400">{state.rivalry.rivalWins}</span>
                  </div>
                </div>
                <div className="w-36">
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-slate-400">TENSION PISTE</span>
                    <span className="text-amber-300 font-bold">{state.rivalry.tension}%</span>
                  </div>
                  <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-rose-500"
                      style={{ width: `${state.rivalry.tension}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-lg uppercase text-white flex items-center gap-2">
                  <Newspaper className="w-5 h-5 text-[#E10600]" /> Kiosque Presse & Unes du Paddock
                </h2>
                <p className="text-xs text-slate-400">
                  Chaque déclaration en interview ou réaction aux rumeurs fait les gros titres ici.
                </p>
              </div>
              <span className="font-mono-num text-xs text-slate-400 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-400" /> {state.pressArticles.length} articles
              </span>
            </div>

            <div className="grid md:grid-cols-2 gap-3.5">
              {state.pressArticles.map((art, idx) => (
                <article
                  key={art.id}
                  className={`bg-[#0B0E15] border rounded-xl p-4 flex flex-col justify-between gap-2.5 ${
                    idx === 0
                      ? 'md:col-span-2 border-slate-700 bg-gradient-to-r from-[#131826] to-[#0B0E15]'
                      : 'border-slate-800'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono-num">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded border font-bold uppercase ${
                            TAG_STYLE[art.tag] ?? 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {art.tag}
                        </span>
                        <span className="text-slate-400 font-semibold">{art.outlet}</span>
                      </div>
                      <span className="text-slate-500">
                        S{art.season} • GP #{art.round}
                      </span>
                    </div>
                    <h3
                      className={`font-display font-black text-white leading-snug ${
                        idx === 0 ? 'text-xl' : 'text-sm'
                      }`}
                    >
                      {art.headline}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{art.lead}</p>
                  </div>
                  {art.quote && (
                    <div className="text-xs italic text-amber-200/90 bg-amber-500/5 border-l-2 border-amber-400 pl-3 py-1.5">
                      {art.quote}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1B: PADDOCK SOCIAL (X) FEED + COMPOSER */}
      {subTab === 'SOCIAL' && (
        <div className="space-y-4">
          {/* Publish Your Own Social Post (1 / GP) */}
          <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
                  <Send className="w-4 h-4 text-sky-400" /> Publier sur Paddock Social (1 post / GP)
                </h2>
                <p className="text-xs text-slate-400">
                  Choisis ton message aux fans, aux rivaux ou aux sponsors pour faire réagir le paddock !
                </p>
              </div>
              {postedThisRound && (
                <span className="text-xs font-mono-num text-emerald-400 font-bold">
                  ✓ Post publié pour ce GP
                </span>
              )}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {[
                {
                  type: 'THANKS' as const,
                  title: '👏 Remercier Fans & Équipe',
                  fx: '+5 Hype • +3 Confiance • +2 Harmonie',
                },
                {
                  type: 'ENGINEER' as const,
                  title: '🎧 Coup de Chapeau Ingénieur',
                  fx: '+7 Complicité Ingénieur • +4 Confiance',
                },
                {
                  type: 'RIVAL' as const,
                  title: '🔥 Pique au Rival (Trash Talk)',
                  fx: '+9 Hype Fans • Réponse du Rival • -3 Harmonie',
                },
                {
                  type: 'SPONSOR' as const,
                  title: '🚀 Teaser Usine & Sponsors',
                  fx: '+8 Satisfaction Sponsors • +3 Hype Fans',
                },
                {
                  type: 'LIFESTYLE' as const,
                  title: '✨ Coulisses & Style de Vie',
                  fx: '+7 Hype Fans • +5 Satisfaction Sponsors',
                },
              ].map((btn) => (
                <button
                  key={btn.type}
                  disabled={postedThisRound}
                  onClick={() => onPublishSocialPost(btn.type)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    postedThisRound
                      ? 'bg-[#0B0E15] border-slate-800 opacity-50 cursor-not-allowed'
                      : 'bg-[#0B0E15] hover:bg-slate-800/80 border-slate-700 hover:border-sky-400 cursor-pointer'
                  }`}
                >
                  <div className="text-xs font-bold text-white">{btn.title}</div>
                  <div className="text-[10px] font-mono-num text-emerald-400 mt-1">{btn.fx}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Live Social Feed */}
          <div className="space-y-3">
            {state.socialPosts.map((post) => (
              <div
                key={post.id}
                className={`bg-[#11151E] border rounded-2xl p-4 space-y-2.5 ${
                  post.tag === 'VOUS' ? 'border-sky-500/60' : 'border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center font-display font-black text-xs text-white shrink-0"
                      style={{ backgroundColor: post.avatarColor }}
                    >
                      {post.authorName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1">
                        <span>{post.authorName}</span>
                        {post.verified && <BadgeCheck className="w-3.5 h-3.5 text-sky-400" />}
                        <span className="text-[11px] font-normal text-slate-400 ml-1">{post.handle}</span>
                      </div>
                      <div className="text-[10px] font-mono-num text-slate-500">GP #{post.round}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono-num px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                    {post.tag}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{post.content}</p>

                <div className="flex items-center gap-5 text-[11px] font-mono-num text-slate-400 pt-1">
                  <span className="flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5 text-rose-400" /> {post.likes.toLocaleString('fr-FR')}
                  </span>
                  <span className="flex items-center gap-1">
                    <Repeat2 className="w-3.5 h-3.5 text-emerald-400" /> {post.reposts.toLocaleString('fr-FR')}
                  </span>
                </div>

                {post.reply && (
                  <div className="bg-[#0B0E15] border-l-2 border-slate-700 pl-3 py-2 rounded-r-lg text-xs text-slate-300">
                    <strong className="text-sky-300">{post.reply.handle}</strong> : {post.reply.text}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: INTERACTIVE PADDOCK RUMORS */}
      {subTab === 'RUMORS' && (
        <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="font-display font-bold text-lg uppercase text-white flex items-center gap-2">
              <MessageSquareWarning className="w-5 h-5 text-purple-400" /> Bruits de Couloir & Rumeurs Paddock
            </h2>
            <p className="text-xs text-slate-400">
              Réagis aux rumeurs de la presse (Mercato, Technique, Sponsors) pour façonner ton image et tes relations !
            </p>
          </div>

          {state.rumors.length === 0 ? (
            <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
              Aucune rumeur active pour l’instant. De nouveaux bruits de couloir apparaîtront après chaque Grand Prix !
            </div>
          ) : (
            <div className="space-y-4">
              {state.rumors.map((rum) => (
                <div
                  key={rum.id}
                  className={`bg-[#0B0E15] border rounded-xl p-4 space-y-3 ${
                    rum.responded ? 'border-slate-800 opacity-70' : 'border-purple-500/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40 font-bold">
                        RUMEUR • {rum.severity}
                      </span>
                      <span className="text-slate-400">{rum.source}</span>
                    </div>
                    <span className="text-slate-500">GP #{rum.round}</span>
                  </div>

                  <div>
                    <h3 className="font-display font-bold text-base text-white">{rum.headline}</h3>
                    <p className="text-xs text-slate-400 mt-1">{rum.details}</p>
                  </div>

                  {rum.responded ? (
                    <div className="text-xs text-emerald-400 font-mono-num flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Réaction publiée dans la presse.
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-2.5 pt-1">
                      {rum.responseOptions.map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => onRespondRumor(rum.id, opt.id)}
                          className="text-left bg-[#11151E] hover:bg-[#1A2132] border border-slate-700 hover:border-purple-400 rounded-xl p-3 cursor-pointer transition-all flex flex-col justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-bold text-white">{opt.label}</div>
                            <div className="text-[11px] italic text-slate-400 mt-1">{opt.quote}</div>
                          </div>
                          <div className="text-[10px] font-mono-num text-emerald-400 pt-1.5 border-t border-slate-800">
                            {opt.effectsSummary}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SPONSOR MARKET (MANAGER) OR PERSONAL HELMET SPONSORS (DRIVER) */}
      {subTab === 'SPONSORS' && state.mode === 'manager' && (
        <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-lg uppercase text-white flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-emerald-400" /> Marché & Négociation Sponsors ({team.shortName})
              </h2>
              <p className="text-xs text-slate-400">
                Plus ta <strong className="text-amber-300">Hype Médias ({rel.fanHype}/100)</strong> est élevée, plus les grandes marques te font des offres lucratives !
              </p>
            </div>

            <div className="flex bg-[#0B0E15] p-1 rounded-lg border border-slate-800 text-xs">
              {([0, 1] as const).map((slot) => (
                <button
                  key={slot}
                  onClick={() => setSponsorSlot(slot)}
                  className={`px-3 py-1.5 rounded font-bold cursor-pointer ${
                    sponsorSlot === slot ? 'bg-emerald-600 text-white' : 'text-slate-400'
                  }`}
                >
                  Remplacer Slot #{slot + 1} ({team.sponsors[slot]?.name ?? 'Libre'})
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {state.sponsorMarket.map((offer) => {
              const unlocked = rel.fanHype >= offer.minFanHype;
              const alreadyActive = team.sponsors.some((s) => s.name === offer.name);
              return (
                <div
                  key={offer.id}
                  className={`bg-[#0B0E15] border rounded-xl p-4 flex flex-col justify-between gap-3 ${
                    alreadyActive
                      ? 'border-emerald-500/60'
                      : unlocked
                      ? 'border-slate-700'
                      : 'border-slate-800 opacity-65'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono-num">
                      <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold">
                        {offer.tier} • {offer.sector}
                      </span>
                      <span className={unlocked ? 'text-emerald-400 font-bold' : 'text-rose-400'}>
                        Hype ≥ {offer.minFanHype}
                      </span>
                    </div>
                    <div className="font-display font-black text-base text-white">{offer.name}</div>
                    <div className="font-mono-num text-sm font-bold text-emerald-400">
                      +{formatMoney(offer.perRacePayout)} / GP
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Prime +{formatMoney(offer.bonusPayout)} : {offer.bonusCondition} ({offer.durationRaces} GP)
                    </div>
                  </div>

                  <button
                    disabled={!unlocked || alreadyActive}
                    onClick={() => onSignTeamSponsor(offer.id, sponsorSlot)}
                    className={`w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                      alreadyActive
                        ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                        : unlocked
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {alreadyActive ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Contrat Actif
                      </>
                    ) : unlocked ? (
                      `Signer sur Slot #${sponsorSlot + 1}`
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" /> Hype Médias {offer.minFanHype} requise
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'SPONSORS' && state.mode === 'driver' && playerDriver && (
        <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-lg uppercase text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" /> Sponsors Personnels & Casque ({activePersonalCount}/2 actifs)
              </h2>
              <p className="text-xs text-slate-400">
                Tes interviews et résultats boostent ta <strong className="text-amber-300">Réputation ({playerDriver.reputation})</strong> et ta{' '}
                <strong className="text-sky-300">Hype Médias ({rel.fanHype})</strong> pour signer des marques personnelles offrant de l’XP bonus à chaque GP !
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-3.5">
            {state.personalSponsors.map((ps) => {
              const unlocked =
                playerDriver.reputation >= ps.minReputation && rel.fanHype >= ps.minFanHype;
              const canSign = unlocked && !ps.active && activePersonalCount < 2;
              return (
                <div
                  key={ps.id}
                  className={`bg-[#0B0E15] border rounded-xl p-4 flex flex-col justify-between gap-3 ${
                    ps.active ? 'border-emerald-500/70' : unlocked ? 'border-slate-700' : 'border-slate-800 opacity-65'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono-num">
                      <span className="text-slate-400 uppercase">{ps.sector}</span>
                      <span className={unlocked ? 'text-emerald-400 font-bold' : 'text-rose-400'}>
                        Rep ≥ {ps.minReputation} • Hype ≥ {ps.minFanHype}
                      </span>
                    </div>
                    <div className="font-display font-black text-base text-white">{ps.brand}</div>
                    <div className="text-xs font-mono-num text-amber-300 font-bold">
                      {ps.signingBonusLabel}
                    </div>
                  </div>

                  <button
                    disabled={!canSign}
                    onClick={() => onSignPersonalSponsor(ps.id)}
                    className={`w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                      ps.active
                        ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                        : canSign
                        ? 'bg-[#E10600] hover:bg-red-600 text-white cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {ps.active ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Sponsor Casque Actif
                      </>
                    ) : activePersonalCount >= 2 ? (
                      '2/2 Emplacements Casque occupés'
                    ) : unlocked ? (
                      'Signer comme Ambassadeur'
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" /> Conditions Médias / Réputation non atteintes
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
