import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Flame,
  Gamepad2,
  Gauge,
  HelpCircle,
  Keyboard,
  Wrench,
  Zap,
} from 'lucide-react';
import { pitWallSound } from '../engine/soundEngine';
import { CareerState } from '../types/f1';

export interface TrainingReward {
  drill: 'STEERING' | 'GEARSHIFT' | 'PITCOMBO';
  medal: 'GOLD' | 'SILVER' | 'BRONZE';
  scoreLabel: string;
  xpBonus: number;
  statBoost?: 'awareness' | 'qualiPace' | 'consistency';
  pitCrewBoost?: number;
  chassisBoost?: number;
  teamTrustBonus?: number;
}

interface TrainingMiniGamesProps {
  state: CareerState;
  trainedDrills: string[];
  onClaimReward: (reward: TrainingReward) => void;
}

type KeyDir = 'LEFT' | 'UP' | 'DOWN' | 'RIGHT';

const DIR_META: Record<KeyDir, { arrow: string; azerty: string; label: string }> = {
  LEFT: { arrow: '←', azerty: 'Q', label: 'Gauche' },
  UP: { arrow: '↑', azerty: 'Z', label: 'Haut' },
  DOWN: { arrow: '↓', azerty: 'S', label: 'Bas' },
  RIGHT: { arrow: '→', azerty: 'D', label: 'Droite' },
};

interface TrackEntity {
  id: number;
  kind: 'APEX' | 'DRS_PAD' | 'TRAFFIC';
  y: number;
  x: number;
  color?: string;
  resolved?: boolean;
}

export const TrainingMiniGames: React.FC<TrainingMiniGamesProps> = ({
  state,
  trainedDrills,
  onClaimReward,
}) => {
  const [activeDrill, setActiveDrill] = useState<'STEERING' | 'GEARSHIFT' | 'PITCOMBO'>(() =>
    state.mode === 'manager' ? 'PITCOMBO' : 'STEERING'
  );
  const [lastOutcome, setLastOutcome] = useState<TrainingReward | null>(null);
  const team = state.teams.find((t) => t.id === state.playerTeamId);
  const carColor = team?.color ?? '#E10600';

  const isDrillClaimed = (drill: string) => trainedDrills.includes(drill);

  const allowedDrills =
    state.mode === 'driver'
      ? (['STEERING', 'GEARSHIFT'] as const)
      : (['PITCOMBO'] as const);

  // =========================================================================
  // MINI-JEU 1: TOUR CHRONO CLAVIER PRO (←/→ steer, ↑/SPACE DRS, ↓ brake, traffic, combos!)
  // =========================================================================
  const [steerRunning, setSteerRunning] = useState(false);
  const [steerTimeLeft, setSteerTimeLeft] = useState(18.0);
  const [carX, setCarX] = useState(260);
  const [carTilt, setCarTilt] = useState(0);
  const [roadOffset, setRoadOffset] = useState(0);
  const [steerScore, setSteerScore] = useState(0);
  const [steerSpeed, setSteerSpeed] = useState(270);
  const [drsBattery, setDrsBattery] = useState(75);
  const [combo, setCombo] = useState(1);
  const [offTrack, setOffTrack] = useState(false);
  const [flashMsg, setFlashMsg] = useState<string | null>(null);
  const [entities, setEntities] = useState<TrackEntity[]>([]);
  const [sectors, setSectors] = useState<('NONE' | 'PURPLE' | 'GREEN' | 'YELLOW')[]>([
    'NONE',
    'NONE',
    'NONE',
  ]);

  const keysHeldRef = useRef<{ left: boolean; right: boolean; drs: boolean; brake: boolean }>({
    left: false,
    right: false,
    drs: false,
    brake: false,
  });

  const steerRef = useRef({
    carX: 260,
    vx: 0,
    t: 0,
    score: 0,
    drs: 75,
    combo: 1,
    entities: [] as TrackEntity[],
    nextId: 1,
    spawnTimer: 0,
    trafficTimer: 0,
    sectorScores: [0, 0, 0],
    lastSectorIdx: 0,
    flashTimer: 0,
  });

  const roadCenterAt = (scrollT: number, y: number) => {
    const phase = scrollT * 1.95 - y * 0.0095;
    return 260 + Math.sin(phase) * 112 + Math.cos(phase * 0.62) * 38;
  };

  const startSteerGame = () => {
    steerRef.current = {
      carX: 260,
      vx: 0,
      t: 0,
      score: 0,
      drs: 80,
      combo: 1,
      entities: [{ id: 1, kind: 'APEX', y: 45, x: roadCenterAt(0.35, 45) }],
      nextId: 2,
      spawnTimer: 0,
      trafficTimer: 0,
      sectorScores: [0, 0, 0],
      lastSectorIdx: 0,
      flashTimer: 0,
    };
    setCarX(260);
    setCarTilt(0);
    setSteerScore(0);
    setDrsBattery(80);
    setCombo(1);
    setSteerTimeLeft(18.0);
    setSectors(['NONE', 'NONE', 'NONE']);
    setFlashMsg(null);
    setEntities(steerRef.current.entities);
    setLastOutcome(null);
    setSteerRunning(true);
    pitWallSound.playLightsOut();
  };

  useEffect(() => {
    if (!steerRunning) return;
    let rafId = 0;
    let lastTs = performance.now();
    const trafficColors = ['#3671C6', '#27F4D2', '#229971', '#00A0DE', '#D4AF37'];

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = steerRef.current;
      st.t += dt;
      if (st.flashTimer > 0) {
        st.flashTimer -= dt;
        if (st.flashTimer <= 0) setFlashMsg(null);
      }

      const remain = Math.max(0, 18.0 - st.t);
      const braking = keysHeldRef.current.brake;

      // Smooth responsive steering physics with slight inertia + sharper turn when braking
      const targetVx =
        (keysHeldRef.current.right ? 1 : 0) * (braking ? 345 : 285) -
        (keysHeldRef.current.left ? 1 : 0) * (braking ? 345 : 285);
      st.vx += (targetVx - st.vx) * Math.min(1, dt * 14);
      st.carX = Math.max(36, Math.min(484, st.carX + st.vx * dt));
      const tilt = (st.vx / 310) * 16;

      const trackCenterAtCar = roadCenterAt(st.t, 285);
      const distFromCenter = Math.abs(st.carX - trackCenterAtCar);
      const onKerb = distFromCenter > 56 && distFromCenter <= 72;
      const isOff = distFromCenter > 72;

      const drsActive = keysHeldRef.current.drs && !braking && !isOff && st.drs > 2;
      if (drsActive) {
        st.drs = Math.max(0, st.drs - 28 * dt);
      } else {
        st.drs = Math.min(100, st.drs + 8 * dt);
      }

      const curSpeed = isOff ? 168 : braking ? 205 : drsActive ? 342 : onKerb ? 268 : 292;
      const prevScore = st.score;

      if (!isOff) {
        st.score += (drsActive ? 140 : braking ? 75 : 105) * dt;
      } else {
        st.score = Math.max(0, st.score - 55 * dt);
        if (st.combo > 1) {
          st.combo = 1;
          setFlashMsg('GRAVIER — COMBO PERDU !');
          st.flashTimer = 0.8;
        }
      }

      // Spawn Apex Gates & DRS Pads
      st.spawnTimer += dt;
      if (st.spawnTimer >= 0.78) {
        st.spawnTimer = 0;
        const isDrsPad = st.nextId % 4 === 0;
        const laneOffset = isDrsPad ? (Math.random() - 0.5) * 44 : (Math.random() - 0.5) * 26;
        st.entities.push({
          id: st.nextId++,
          kind: isDrsPad ? 'DRS_PAD' : 'APEX',
          y: -18,
          x: roadCenterAt(st.t + 0.32, 0) + laneOffset,
        });
      }

      // Spawn slower AI Traffic cars to overtake cleanly!
      st.trafficTimer += dt;
      if (st.trafficTimer >= 2.65) {
        st.trafficTimer = 0;
        const side = Math.random() < 0.5 ? -28 : 28;
        st.entities.push({
          id: st.nextId++,
          kind: 'TRAFFIC',
          y: -30,
          x: roadCenterAt(st.t + 0.32, 0) + side,
          color: trafficColors[st.nextId % trafficColors.length],
        });
      }

      const scrollPx = curSpeed * 0.96 * dt;
      st.entities = st.entities
        .map((ent) => {
          const ny = ent.y + (ent.kind === 'TRAFFIC' ? scrollPx * 0.62 : scrollPx);
          let resolved = ent.resolved;

          if (!resolved && ent.kind === 'APEX' && Math.abs(ny - 285) < 25 && Math.abs(ent.x - st.carX) < 40) {
            resolved = true;
            const pts = 190 * st.combo;
            st.score += pts;
            st.combo = Math.min(4, st.combo + 1);
            setFlashMsg(`APEX +${pts} (x${st.combo}) !`);
            st.flashTimer = 0.75;
            pitWallSound.playBoxConfirm();
          } else if (!resolved && ent.kind === 'DRS_PAD' && Math.abs(ny - 285) < 26 && Math.abs(ent.x - st.carX) < 38) {
            resolved = true;
            st.drs = Math.min(100, st.drs + 42);
            st.score += 120;
            setFlashMsg('⚡ BATTERIE ERS/DRS +42% !');
            st.flashTimer = 0.75;
            pitWallSound.playRadioBeep();
          } else if (!resolved && ent.kind === 'TRAFFIC') {
            // Check collision vs clean overtake!
            if (Math.abs(ny - 285) < 28 && Math.abs(ent.x - st.carX) < 24) {
              resolved = true;
              st.score = Math.max(0, st.score - 220);
              st.combo = 1;
              setFlashMsg('💥 CONTACT RETARDATAIRE (-220) !');
              st.flashTimer = 0.9;
              pitWallSound.playAlertSiren(false);
            } else if (ny > 312) {
              resolved = true;
              st.score += 160;
              setFlashMsg('🔥 DÉPASSEMENT PROPRE +160 !');
              st.flashTimer = 0.75;
              pitWallSound.playBoxConfirm();
            }
          }

          return { ...ent, y: ny, resolved };
        })
        .filter((e) => e.y < 380);

      // Live Sector Splits at 6s, 12s, 18s!
      const secIdx = Math.min(2, Math.floor(st.t / 6));
      st.sectorScores[secIdx] += Math.max(0, st.score - prevScore);
      if (secIdx > st.lastSectorIdx) {
        const finishedSec = st.lastSectorIdx;
        const pts = st.sectorScores[finishedSec];
        const grade = pts >= 1450 ? 'PURPLE' : pts >= 950 ? 'GREEN' : 'YELLOW';
        setSectors((prev) => prev.map((s, idx) => (idx === finishedSec ? grade : s)));
        st.lastSectorIdx = secIdx;
      }

      setCarX(st.carX);
      setCarTilt(tilt);
      setRoadOffset(st.t);
      setSteerScore(Math.round(st.score));
      setSteerSpeed(curSpeed);
      setDrsBattery(Math.round(st.drs));
      setCombo(st.combo);
      setOffTrack(isOff);
      setSteerTimeLeft(+remain.toFixed(1));
      setEntities([...st.entities]);

      if (remain <= 0) {
        setSteerRunning(false);
        const s3Pts = st.sectorScores[2];
        setSectors((prev) => [prev[0], prev[1], s3Pts >= 1450 ? 'PURPLE' : s3Pts >= 950 ? 'GREEN' : 'YELLOW']);
        const finalScore = Math.round(st.score);
        const medal: TrainingReward['medal'] =
          finalScore >= 4200 ? 'GOLD' : finalScore >= 2600 ? 'SILVER' : 'BRONZE';
        const lapSec = +(81.8 - Math.min(6.4, finalScore / 820)).toFixed(3);
        const reward: TrainingReward = {
          drill: 'STEERING',
          medal,
          scoreLabel: `Tour Chrono 1:${(lapSec - 60).toFixed(3)} • ${finalScore} pts (${medal})`,
          xpBonus: medal === 'GOLD' ? 185 : medal === 'SILVER' ? 125 : 75,
          statBoost: medal === 'GOLD' ? 'qualiPace' : medal === 'SILVER' ? 'consistency' : undefined,
          chassisBoost: medal === 'GOLD' ? 0.6 : medal === 'SILVER' ? 0.3 : 0,
          teamTrustBonus: medal === 'GOLD' ? 4 : 2,
        };
        setLastOutcome(reward);
        pitWallSound.playChequeredFlag();
        if (!isDrillClaimed('STEERING')) onClaimReward(reward);
        return;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [steerRunning, trainedDrills, onClaimReward]);

  // =========================================================================
  // MINI-JEU 2: VOLANT F1 — BOÎTE 8 RAPPORTS (↑ / ESPACE) + FREINAGE 100M (↓)
  // =========================================================================
  const [shiftPhase, setShiftPhase] = useState<'IDLE' | 'SHIFTING' | 'BRAKING'>('IDLE');
  const [gear, setGear] = useState(1);
  const [rpmPct, setRpmPct] = useState(20);
  const [speedKmh, setSpeedKmh] = useState(80);
  const [perfectShifts, setPerfectShifts] = useState(0);
  const [brakeDist, setBrakeDist] = useState(240);
  const shiftRef = useRef({
    gear: 1,
    rpm: 20,
    speed: 80,
    perfects: 0,
    goodShifts: 0,
    dist: 240,
  });

  const startGearShiftGame = () => {
    shiftRef.current = { gear: 1, rpm: 22, speed: 75, perfects: 0, goodShifts: 0, dist: 240 };
    setGear(1);
    setRpmPct(22);
    setSpeedKmh(75);
    setPerfectShifts(0);
    setBrakeDist(240);
    setLastOutcome(null);
    setShiftPhase('SHIFTING');
    pitWallSound.playLightsOut();
  };

  useEffect(() => {
    if (shiftPhase === 'IDLE') return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const s = shiftRef.current;

      if (shiftPhase === 'SHIFTING') {
        const climbRate = Math.max(46, 98 - s.gear * 7.2);
        s.rpm = Math.min(100, s.rpm + climbRate * dt);
        s.speed = Math.round(55 + (s.gear - 1) * 34 + (s.rpm / 100) * 36);
        setRpmPct(Math.round(s.rpm));
        setSpeedKmh(s.speed);
      } else if (shiftPhase === 'BRAKING') {
        s.dist = Math.max(0, s.dist - 108 * dt);
        setBrakeDist(Math.round(s.dist));
        if (s.dist <= 0) {
          setShiftPhase('IDLE');
          const reward: TrainingReward = {
            drill: 'GEARSHIFT',
            medal: 'BRONZE',
            scoreLabel: `Freinage manqué (${s.perfects}/7 rapports violets) — BRONZE`,
            xpBonus: 70,
            teamTrustBonus: 1,
          };
          setLastOutcome(reward);
          if (!isDrillClaimed('GEARSHIFT')) onClaimReward(reward);
          return;
        }
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [shiftPhase, trainedDrills, onClaimReward]);

  const handleShiftUp = useCallback(() => {
    if (shiftPhase !== 'SHIFTING') return;
    const s = shiftRef.current;
    const isPurple = s.rpm >= 82 && s.rpm <= 97;
    const isGood = s.rpm >= 70 && s.rpm < 100;
    if (isPurple) {
      s.perfects += 1;
      pitWallSound.playBoxConfirm();
    } else if (isGood) {
      s.goodShifts += 1;
      pitWallSound.playRadioBeep();
    } else {
      pitWallSound.playAlertSiren(false);
    }

    if (s.gear >= 7) {
      s.gear = 8;
      s.rpm = 88;
      s.speed = 338;
      setGear(8);
      setPerfectShifts(s.perfects);
      setShiftPhase('BRAKING');
    } else {
      s.gear += 1;
      s.rpm = 34;
      setGear(s.gear);
      setRpmPct(34);
      setPerfectShifts(s.perfects);
    }
  }, [shiftPhase]);

  const handleBrakeDown = useCallback(() => {
    if (shiftPhase !== 'BRAKING') return;
    const s = shiftRef.current;
    const errM = Math.abs(s.dist - 100);
    setShiftPhase('IDLE');
    pitWallSound.playChequeredFlag();

    const totalScore = s.perfects * 14 + s.goodShifts * 7 + Math.max(0, 35 - errM * 1.1);
    const medal: TrainingReward['medal'] =
      totalScore >= 88 ? 'GOLD' : totalScore >= 58 ? 'SILVER' : 'BRONZE';
    const reward: TrainingReward = {
      drill: 'GEARSHIFT',
      medal,
      scoreLabel: `${s.perfects}/7 shifts violets • Freinage ±${Math.round(errM)}m (${medal})`,
      xpBonus: medal === 'GOLD' ? 175 : medal === 'SILVER' ? 115 : 70,
      statBoost: medal === 'GOLD' ? 'awareness' : undefined,
      pitCrewBoost: medal === 'GOLD' ? 1 : 0,
      teamTrustBonus: medal === 'GOLD' ? 4 : 2,
    };
    setLastOutcome(reward);
    if (!isDrillClaimed('GEARSHIFT')) onClaimReward(reward);
  }, [shiftPhase, trainedDrills, onClaimReward]);

  // =========================================================================
  // MINI-JEU 3: ARRÊT AUX STANDS COMBO CLAVIER (← ↑ ↓ → ou Q Z S D)
  // =========================================================================
  const [comboRunning, setComboRunning] = useState(false);
  const [comboSeq, setComboSeq] = useState<KeyDir[]>([]);
  const [comboIdx, setComboIdx] = useState(0);
  const [comboPenaltySec, setComboPenaltySec] = useState(0);
  const [comboElapsed, setComboElapsed] = useState(0);
  const comboStartTs = useRef(0);

  const startPitCombo = () => {
    const dirs: KeyDir[] = ['LEFT', 'UP', 'DOWN', 'RIGHT'];
    const seq: KeyDir[] = Array.from({ length: 8 }, () => dirs[Math.floor(Math.random() * 4)]);
    setComboSeq(seq);
    setComboIdx(0);
    setComboPenaltySec(0);
    setComboElapsed(0);
    setLastOutcome(null);
    comboStartTs.current = performance.now();
    setComboRunning(true);
    pitWallSound.playRadioBeep();
  };

  useEffect(() => {
    if (!comboRunning) return;
    const id = window.setInterval(() => {
      setComboElapsed(+((performance.now() - comboStartTs.current) / 1000).toFixed(2));
    }, 40);
    return () => window.clearInterval(id);
  }, [comboRunning]);

  const pressComboDir = useCallback(
    (dir: KeyDir) => {
      if (!comboRunning) return;
      const expected = comboSeq[comboIdx];
      if (dir === expected) {
        pitWallSound.playBoxConfirm();
        if (comboIdx + 1 >= comboSeq.length) {
          setComboRunning(false);
          const rawSec = (performance.now() - comboStartTs.current) / 1000;
          const pitSec = +(1.25 + rawSec * 0.28 + comboPenaltySec).toFixed(2);
          const medal: TrainingReward['medal'] =
            pitSec <= 2.25 ? 'GOLD' : pitSec <= 2.85 ? 'SILVER' : 'BRONZE';
          const reward: TrainingReward = {
            drill: 'PITCOMBO',
            medal,
            scoreLabel: `Pit Stop Clavier en ${pitSec.toFixed(2)}s (${medal})`,
            xpBonus: medal === 'GOLD' ? 165 : medal === 'SILVER' ? 115 : 70,
            pitCrewBoost: medal === 'GOLD' ? 2 : medal === 'SILVER' ? 1 : 0,
            teamTrustBonus: medal === 'GOLD' ? 4 : 2,
          };
          setLastOutcome(reward);
          pitWallSound.playChequeredFlag();
          if (!isDrillClaimed('PITCOMBO')) onClaimReward(reward);
        } else {
          setComboIdx((i) => i + 1);
        }
      } else {
        pitWallSound.playAlertSiren(false);
        setComboPenaltySec((p) => +(p + 0.35).toFixed(2));
      }
    },
    [comboRunning, comboSeq, comboIdx, comboPenaltySec, trainedDrills, onClaimReward]
  );

  // =========================================================================
  // GLOBAL KEYBOARD LISTENERS
  // =========================================================================
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();

      if (activeDrill === 'STEERING' && steerRunning) {
        if (e.key === 'ArrowLeft' || k === 'q' || k === 'a') {
          e.preventDefault();
          keysHeldRef.current.left = true;
        }
        if (e.key === 'ArrowRight' || k === 'd') {
          e.preventDefault();
          keysHeldRef.current.right = true;
        }
        if (e.key === 'ArrowUp' || k === 'z' || k === 'w' || e.code === 'Space') {
          e.preventDefault();
          keysHeldRef.current.drs = true;
        }
        if (e.key === 'ArrowDown' || k === 's') {
          e.preventDefault();
          keysHeldRef.current.brake = true;
        }
      } else if (activeDrill === 'GEARSHIFT' && shiftPhase !== 'IDLE') {
        if (e.key === 'ArrowUp' || k === 'z' || k === 'w' || e.code === 'Space') {
          e.preventDefault();
          handleShiftUp();
        } else if (e.key === 'ArrowDown' || k === 's') {
          e.preventDefault();
          handleBrakeDown();
        }
      } else if (activeDrill === 'PITCOMBO' && comboRunning) {
        if (e.key === 'ArrowLeft' || k === 'q' || k === 'a') {
          e.preventDefault();
          pressComboDir('LEFT');
        } else if (e.key === 'ArrowUp' || k === 'z' || k === 'w') {
          e.preventDefault();
          pressComboDir('UP');
        } else if (e.key === 'ArrowDown' || k === 's') {
          e.preventDefault();
          pressComboDir('DOWN');
        } else if (e.key === 'ArrowRight' || k === 'd') {
          e.preventDefault();
          pressComboDir('RIGHT');
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowLeft' || k === 'q' || k === 'a') keysHeldRef.current.left = false;
      if (e.key === 'ArrowRight' || k === 'd') keysHeldRef.current.right = false;
      if (e.key === 'ArrowUp' || k === 'z' || k === 'w' || e.code === 'Space') keysHeldRef.current.drs = false;
      if (e.key === 'ArrowDown' || k === 's') keysHeldRef.current.brake = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [activeDrill, steerRunning, shiftPhase, handleShiftUp, handleBrakeDown, comboRunning, pressComboDir]);

  // Smooth scrolling kerbs & asphalt geometry for Mini-Game 1
  const { roadPoly, leftKerbLine, rightKerbLine, centerLine } = React.useMemo(() => {
    const leftPts: string[] = [];
    const rightPts: string[] = [];
    const centerPts: string[] = [];
    const halfW = 68;
    for (let y = 0; y <= 360; y += 15) {
      const cx = roadCenterAt(roadOffset, y);
      leftPts.push(`${(cx - halfW).toFixed(1)},${y}`);
      rightPts.push(`${(cx + halfW).toFixed(1)},${y}`);
      centerPts.push(`${cx.toFixed(1)},${y}`);
    }
    return {
      roadPoly: [...leftPts, ...[...rightPts].reverse()].join(' '),
      leftKerbLine: leftPts.join(' '),
      rightKerbLine: rightPts.join(' '),
      centerLine: centerPts.join(' '),
    };
  }, [roadOffset]);

  const claimedAllowedCount = allowedDrills.filter((id) => trainedDrills.includes(id)).length;
  const remainingBonuses = allowedDrills.length - claimedAllowedCount;

  const drillCatalog = [
    {
      id: 'STEERING' as const,
      shortTitle: 'Tour Chrono',
      title: 'Tour Chrono PRO',
      rewardHint: '+1 Tour Chrono + 185 XP',
      icon: Gamepad2,
    },
    {
      id: 'GEARSHIFT' as const,
      shortTitle: 'Boîte 8 & Frein',
      title: 'Boîte 8 & Frein 100m',
      rewardHint: '+1 Vision + 175 XP',
      icon: Gauge,
    },
    {
      id: 'PITCOMBO' as const,
      shortTitle: 'Pit Stop 4 Roues',
      title: 'Entraînement Stands (4 Roues)',
      rewardHint: '+2 Équipe Stands Permanent',
      icon: Wrench,
    },
  ].filter((d) => (allowedDrills as readonly string[]).includes(d.id));

  return (
    <div className="space-y-3">
      {/* Compact 1-Line Selector + Bonus Counter (Mobile Fit-to-Screen) */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#11151E] border border-slate-800 rounded-xl p-2.5">
        <div className="flex items-center gap-1.5">
          {drillCatalog.map((d) => {
            const Ic = d.icon;
            const active = activeDrill === d.id;
            const claimed = isDrillClaimed(d.id);
            return (
              <button
                key={d.id}
                onClick={() => {
                  setActiveDrill(d.id);
                  setSteerRunning(false);
                  setShiftPhase('IDLE');
                  setComboRunning(false);
                  setLastOutcome(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#E10600] text-white'
                    : 'bg-[#090B10] border border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                <Ic className="w-3.5 h-3.5 shrink-0" />
                <span>{d.shortTitle}</span>
                {claimed && <span className="text-[10px]">✓</span>}
              </button>
            );
          })}
        </div>

        <span
          className={`px-2.5 py-1 rounded-lg text-[10px] font-mono-num font-bold border ${
            remainingBonuses === 0
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : 'bg-amber-500/20 border-amber-400/50 text-amber-200'
          }`}
        >
          {remainingBonuses === 0
            ? '✓ Bonus GP validé (Libre)'
            : `⚡ ${remainingBonuses}/${allowedDrills.length} Bonus`}
        </span>
      </div>

      {/* ACTIVE MINI-GAME ARENA (100% Fit Inside Single Phone Screen) */}
      <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-3 sm:p-4 space-y-3">
        {/* === GAME 1: ENHANCED TOP-DOWN F1 FLYING LAP === */}
        {activeDrill === 'STEERING' && (
          <div className="grid lg:grid-cols-12 gap-3 sm:gap-5 items-center">
            <div className="lg:col-span-8 flex justify-center">
              <div className="relative bg-[#0E1A14] border-2 border-slate-700 rounded-2xl overflow-hidden w-full max-w-[540px]">
                <svg viewBox="0 0 520 360" className="w-full h-[225px] sm:h-[320px] block">
                  {/* Grass / Gravel background */}
                  <rect width="520" height="360" fill="#101D16" />

                  {/* Scrolling speed lines */}
                  {[0, 1, 2, 3, 4, 5].map((i) => {
                    const ly = ((roadOffset * 290 + i * 65) % 390) - 20;
                    return (
                      <g key={i} opacity={0.22}>
                        <line x1={18} y1={ly} x2={18} y2={ly + 24} stroke="#94A3B8" strokeWidth="2" />
                        <line x1={502} y1={ly} x2={502} y2={ly + 24} stroke="#94A3B8" strokeWidth="2" />
                      </g>
                    );
                  })}

                  {/* Painted F1 Kerbs Base (White) + Red Alternating Dashes */}
                  <polygon points={roadPoly} fill="#171C26" />
                  <polyline points={leftKerbLine} fill="none" stroke="#FFFFFF" strokeWidth="8" />
                  <polyline
                    points={leftKerbLine}
                    fill="none"
                    stroke="#E10600"
                    strokeWidth="8"
                    strokeDasharray="14 14"
                    strokeDashoffset={-(roadOffset * 280) % 28}
                  />
                  <polyline points={rightKerbLine} fill="none" stroke="#FFFFFF" strokeWidth="8" />
                  <polyline
                    points={rightKerbLine}
                    fill="none"
                    stroke="#E10600"
                    strokeWidth="8"
                    strokeDasharray="14 14"
                    strokeDashoffset={-(roadOffset * 280) % 28}
                  />

                  {/* Ideal racing center dashed line */}
                  <polyline
                    points={centerLine}
                    fill="none"
                    stroke="#334155"
                    strokeWidth="2"
                    strokeDasharray="10 12"
                    strokeDashoffset={-(roadOffset * 260) % 22}
                  />

                  {/* Track Entities: Apex Gates, DRS Recharge Pads, AI Traffic Cars */}
                  {entities.map((ent) => {
                    if (ent.kind === 'APEX') {
                      return (
                        <g key={ent.id} transform={`translate(${ent.x.toFixed(1)}, ${ent.y.toFixed(1)})`}>
                          <rect
                            x={-30}
                            y={-6}
                            width={60}
                            height={12}
                            rx={5}
                            fill={ent.resolved ? '#22C55E' : '#FACC15'}
                            fillOpacity={ent.resolved ? 0.3 : 0.9}
                          />
                          <text x={0} y={3} textAnchor="middle" fill="#090B10" fontSize="8" fontWeight="900" className="font-mono-num">
                            {ent.resolved ? 'APEX ✓' : 'APEX'}
                          </text>
                        </g>
                      );
                    }
                    if (ent.kind === 'DRS_PAD') {
                      return (
                        <g key={ent.id} transform={`translate(${ent.x.toFixed(1)}, ${ent.y.toFixed(1)})`}>
                          <rect
                            x={-22}
                            y={-12}
                            width={44}
                            height={24}
                            rx={5}
                            fill="#10B981"
                            fillOpacity={ent.resolved ? 0.15 : 0.35}
                            stroke="#34D399"
                            strokeWidth="1.5"
                          />
                          <text x={0} y={3} textAnchor="middle" fill="#6EE7B7" fontSize="8.5" fontWeight="900" className="font-mono-num">
                            ⚡ERS
                          </text>
                        </g>
                      );
                    }
                    // AI Traffic Car
                    return (
                      <g key={ent.id} transform={`translate(${ent.x.toFixed(1)}, ${ent.y.toFixed(1)})`} opacity={ent.resolved ? 0.45 : 1}>
                        <rect x={-11} y={-18} width={22} height={4} rx={1} fill={ent.color ?? '#38BDF8'} />
                        <rect x={-12} y={-11} width={4} height={9} rx={1} fill="#090B10" stroke="#94A3B8" strokeWidth="0.8" />
                        <rect x={8} y={-11} width={4} height={9} rx={1} fill="#090B10" stroke="#94A3B8" strokeWidth="0.8" />
                        <polygon points="0,-20 7,-5 8,12 -8,12 -7,-5" fill={ent.color ?? '#38BDF8'} stroke="#090B10" strokeWidth="1" />
                        <rect x={-12} y={5} width={5} height={10} rx={1} fill="#090B10" stroke="#94A3B8" strokeWidth="0.8" />
                        <rect x={7} y={5} width={5} height={10} rx={1} fill="#090B10" stroke="#94A3B8" strokeWidth="0.8" />
                        <rect x={-9} y={15} width={18} height={3.5} rx={1} fill="#CBD5E1" />
                      </g>
                    );
                  })}

                  {/* Player F1 Car with Dynamic Steering Tilt! */}
                  <g transform={`translate(${carX.toFixed(1)}, 285) rotate(${carTilt.toFixed(1)})`}>
                    {/* Gravel dust sparks when off-track */}
                    {offTrack && steerRunning && (
                      <g opacity={0.8}>
                        <circle cx={-12} cy={22} r={4} fill="#D97706" />
                        <circle cx={12} cy={24} r={3.5} fill="#F59E0B" />
                      </g>
                    )}
                    {/* DRS Neon Wake */}
                    {keysHeldRef.current.drs && drsBattery > 2 && !offTrack && steerRunning && (
                      <polygon points="-6,21 6,21 0,40" fill="#38BDF8" fillOpacity={0.85} />
                    )}
                    <rect x={-14} y={-24} width={28} height={5} rx={1.5} fill={carColor} />
                    <rect x={-15} y={-15} width={5.5} height={11.5} rx={1.5} fill="#090B10" stroke="#E2E8F0" strokeWidth="1" />
                    <rect x={9.5} y={-15} width={5.5} height={11.5} rx={1.5} fill="#090B10" stroke="#E2E8F0" strokeWidth="1" />
                    <polygon points="0,-26 8.5,-7 10.5,15 -10.5,15 -8.5,-7" fill={carColor} stroke="#FFFFFF" strokeWidth="1.2" />
                    <circle cx={0} cy={2} r={3.8} fill="#FACC15" />
                    <rect x={-16} y={7} width={6} height={12.5} rx={1.5} fill="#090B10" stroke="#E2E8F0" strokeWidth="1" />
                    <rect x={10} y={7} width={6} height={12.5} rx={1.5} fill="#090B10" stroke="#E2E8F0" strokeWidth="1" />
                    <rect x={-11.5} y={19} width={23} height={4.5} rx={1} fill="#F8FAFC" />
                    {/* Red brake rain-light when braking! */}
                    {keysHeldRef.current.brake && steerRunning && (
                      <circle cx={0} cy={24} r={3.5} fill="#FF0000" />
                    )}
                  </g>
                </svg>

                {/* Top Live Telemetry HUD */}
                <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between font-mono-num text-xs pointer-events-none">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-black/80 text-white font-bold">
                      ⏱️ {steerTimeLeft.toFixed(1)}s
                    </span>
                    <span className="px-2 py-0.5 rounded bg-black/80 text-amber-300 font-black">
                      x{combo}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {sectors.map((s, idx) => (
                      <span
                        key={idx}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                          s === 'PURPLE'
                            ? 'bg-purple-600 text-white'
                            : s === 'GREEN'
                            ? 'bg-emerald-600 text-white'
                            : s === 'YELLOW'
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-black/70 text-slate-500'
                        }`}
                      >
                        S{idx + 1}
                      </span>
                    ))}
                  </div>
                  <span className={`px-2 py-0.5 rounded font-bold ${offTrack ? 'bg-rose-600 text-white' : 'bg-black/80 text-emerald-400'}`}>
                    {offTrack ? 'GRAVIER !' : `${steerSpeed} km/h`}
                  </span>
                </div>

                {/* Live Floating Action Callout */}
                {flashMsg && (
                  <div className="absolute top-12 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/85 border border-amber-400/60 text-amber-300 font-mono-num text-xs font-black pointer-events-none animate-flash-pop">
                    {flashMsg}
                  </div>
                )}

                {/* Bottom Score + DRS Battery Strip */}
                <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between gap-3 bg-black/75 px-3 py-1.5 rounded-lg border border-slate-800 pointer-events-none font-mono-num text-[11px]">
                  <span className="text-amber-300 font-black">SCORE {steerScore}</span>
                  <div className="flex items-center gap-2 flex-1 max-w-[180px]">
                    <span className="text-sky-400 font-bold">DRS</span>
                    <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-sky-400 transition-all" style={{ width: `${drsBattery}%` }} />
                    </div>
                    <span className="text-white w-8 text-right">{drsBattery}%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-2.5">
              <div className="hidden lg:block">
                <h3 className="font-display font-bold text-base text-white">Tour Chrono PRO</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Vise les portes <strong className="text-amber-300">APEX</strong> (x4), recharge l’<strong className="text-emerald-400">ERS</strong> et double le trafic (+160 pts).
                </p>
              </div>

              {/* Compact Multi-Touch Gamepad (fits directly below SVG on mobile) */}
              <div className="grid grid-cols-2 gap-2 font-mono-num text-center text-xs">
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    keysHeldRef.current.left = true;
                  }}
                  onPointerUp={() => (keysHeldRef.current.left = false)}
                  onPointerLeave={() => (keysHeldRef.current.left = false)}
                  onPointerCancel={() => (keysHeldRef.current.left = false)}
                  className="bg-[#121722] border-2 border-slate-600 rounded-xl py-2.5 px-2 text-white font-black cursor-pointer active:bg-slate-600 active:border-white touch-gamepad-btn"
                >
                  <div className="text-sm sm:text-base leading-none">◀ GAUCHE</div>
                  <div className="text-[9px] text-slate-400 mt-0.5 hidden sm:block">← / Q</div>
                </button>
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    keysHeldRef.current.right = true;
                  }}
                  onPointerUp={() => (keysHeldRef.current.right = false)}
                  onPointerLeave={() => (keysHeldRef.current.right = false)}
                  onPointerCancel={() => (keysHeldRef.current.right = false)}
                  className="bg-[#121722] border-2 border-slate-600 rounded-xl py-2.5 px-2 text-white font-black cursor-pointer active:bg-slate-600 active:border-white touch-gamepad-btn"
                >
                  <div className="text-sm sm:text-base leading-none">DROITE ▶</div>
                  <div className="text-[9px] text-slate-400 mt-0.5 hidden sm:block">→ / D</div>
                </button>
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    keysHeldRef.current.brake = true;
                  }}
                  onPointerUp={() => (keysHeldRef.current.brake = false)}
                  onPointerLeave={() => (keysHeldRef.current.brake = false)}
                  onPointerCancel={() => (keysHeldRef.current.brake = false)}
                  className="bg-rose-950/40 border-2 border-rose-500/60 rounded-xl py-2 px-2 text-rose-200 font-black cursor-pointer active:bg-rose-600 active:text-white touch-gamepad-btn"
                >
                  <div className="text-xs sm:text-sm leading-none">🛑 FREIN</div>
                </button>
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    keysHeldRef.current.drs = true;
                  }}
                  onPointerUp={() => (keysHeldRef.current.drs = false)}
                  onPointerLeave={() => (keysHeldRef.current.drs = false)}
                  onPointerCancel={() => (keysHeldRef.current.drs = false)}
                  className="bg-sky-950/40 border-2 border-sky-400/60 rounded-xl py-2 px-2 text-sky-200 font-black cursor-pointer active:bg-sky-500 active:text-slate-950 touch-gamepad-btn"
                >
                  <div className="text-xs sm:text-sm leading-none">⚡ DRS / ERS</div>
                </button>
              </div>

              <button
                onClick={startSteerGame}
                disabled={steerRunning}
                className={`w-full py-2.5 sm:py-3 rounded-xl font-display font-black uppercase text-xs sm:text-sm cursor-pointer ${
                  steerRunning
                    ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                    : 'bg-[#E10600] hover:bg-red-600 text-white'
                }`}
              >
                {steerRunning ? `⏱️ Tour en cours (${steerTimeLeft.toFixed(1)}s)...` : 'Lancer le Tour Chrono PRO'}
              </button>
            </div>
          </div>
        )}

        {/* === GAME 2: F1 STEERING WHEEL GEAR SHIFT + BRAKING === */}
        {activeDrill === 'GEARSHIFT' && (
          <div className="space-y-5 max-w-2xl mx-auto">
            <div className="bg-[#090B10] border-2 border-slate-700 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                {Array.from({ length: 15 }, (_, i) => {
                  const threshold = ((i + 1) / 15) * 100;
                  const lit = rpmPct >= threshold;
                  const ledColor =
                    i < 5
                      ? lit
                        ? 'bg-emerald-400 shadow-[0_0_10px_#34D399]'
                        : 'bg-slate-800'
                      : i < 11
                      ? lit
                        ? 'bg-red-500 shadow-[0_0_10px_#EF4444]'
                        : 'bg-slate-800'
                      : lit
                      ? 'bg-purple-400 shadow-[0_0_14px_#C084FC]'
                      : 'bg-slate-800 border border-purple-500/40';
                  return <div key={i} className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full transition-all ${ledColor}`} />;
                })}
              </div>

              <div className="grid grid-cols-3 gap-3 text-center font-mono-num">
                <div className="bg-[#11151E] border border-slate-800 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">VITESSE</div>
                  <div className="text-2xl font-black text-white">
                    {speedKmh} <span className="text-xs text-slate-500">km/h</span>
                  </div>
                </div>
                <div className="bg-[#11151E] border border-slate-800 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">RAPPORT</div>
                  <div className="text-3xl font-black text-amber-300">{gear} / 8</div>
                </div>
                <div className="bg-[#11151E] border border-slate-800 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">SHIFTS VIOLETS</div>
                  <div className="text-2xl font-black text-purple-400">{perfectShifts} / 7</div>
                </div>
              </div>

              {shiftPhase === 'BRAKING' && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="flex justify-between font-mono-num text-xs">
                    <span className="text-rose-400 font-bold">ZONE DE FREINAGE MONZA — APPUIE SUR [↓ / S] À 100m !</span>
                    <span className="text-amber-300 font-black">{brakeDist} m</span>
                  </div>
                  <div className="relative h-7 bg-slate-900 rounded-lg overflow-hidden border border-slate-700">
                    <div className="absolute top-0 bottom-0 bg-emerald-500/30 border-x-2 border-emerald-400" style={{ left: '54%', width: '9%' }} />
                    <div
                      className="absolute top-0.5 bottom-0.5 w-3 bg-amber-400 rounded"
                      style={{ left: `${((240 - brakeDist) / 240) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {shiftPhase === 'IDLE' ? (
              <button
                onClick={startGearShiftGame}
                className="w-full py-3.5 rounded-xl bg-[#E10600] hover:bg-red-600 text-white font-display font-black uppercase text-sm cursor-pointer"
              >
                Lancer le Départ Boîte 8 Rapports (↑ / ESPACE puis ↓)
              </button>
            ) : shiftPhase === 'SHIFTING' ? (
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleShiftUp();
                }}
                className="w-full py-5 rounded-xl bg-purple-600 hover:bg-purple-500 active:bg-purple-400 text-white font-display font-black uppercase text-base cursor-pointer touch-gamepad-btn shadow-lg shadow-purple-900/40"
              >
                ⬆️ MONTER UN RAPPORT DANS LA ZONE VIOLETTE ! (TAP / ↑ / ESPACE)
              </button>
            ) : (
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleBrakeDown();
                }}
                className="w-full py-5 rounded-xl bg-rose-600 hover:bg-rose-500 active:bg-rose-400 text-white font-display font-black uppercase text-base cursor-pointer animate-pulse touch-gamepad-btn shadow-lg shadow-rose-900/40"
              >
                ⬇️ FREINER AU PANNEAU 100M ! (TAP / ↓ / S)
              </button>
            )}
          </div>
        )}

        {/* === GAME 3: PIT STOP 4-KEY COMBO === */}
        {activeDrill === 'PITCOMBO' && (
          <div className="space-y-5 max-w-2xl mx-auto">
            <div className="flex items-center justify-between font-mono-num text-xs">
              <span className="text-slate-300 font-bold">
                Séquence Pit Stop ({comboIdx}/{comboSeq.length || 8}) — Flèches ou Q Z S D
              </span>
              <span className="text-amber-300 font-bold">
                Chrono : {comboElapsed.toFixed(2)}s {comboPenaltySec > 0 ? `(+${comboPenaltySec}s err.)` : ''}
              </span>
            </div>

            <div className="bg-[#090B10] border border-slate-800 rounded-2xl p-5">
              {comboSeq.length === 0 ? (
                <div className="text-center text-xs text-slate-400 py-4">
                  Enchaîne 8 touches directionnelles (<strong className="text-white">← ↑ ↓ →</strong> ou <strong className="text-white">Q Z S D</strong>) le plus vite possible pour démonter et serrer les 4 pneus !
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {comboSeq.map((dir, i) => {
                    const done = i < comboIdx;
                    const current = i === comboIdx && comboRunning;
                    const meta = DIR_META[dir];
                    return (
                      <div
                        key={i}
                        className={`py-3 rounded-xl border text-center font-mono-num transition-all ${
                          done
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                            : current
                            ? 'bg-[#E10600] border-white text-white scale-110 shadow-lg shadow-red-600/40'
                            : 'bg-[#11151E] border-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="text-lg font-black">{meta.arrow}</div>
                        <div className="text-[10px] opacity-80">{meta.azerty}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {!comboRunning ? (
              <button
                onClick={startPitCombo}
                className="w-full py-3.5 rounded-xl bg-[#E10600] hover:bg-red-600 text-white font-display font-black uppercase text-sm cursor-pointer"
              >
                Lancer le Pit Stop Combo (Pad Tactile / Clavier ← ↑ ↓ →)
              </button>
            ) : (
              <div className="bg-[#0B0E15] border border-slate-800 rounded-2xl p-3 space-y-2">
                <div className="text-[10px] font-mono-num uppercase text-slate-400 text-center">
                  🎮 PAD TACTILE PIT CREW (TAP INSTANTANÉ)
                </div>
                <div className="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto">
                  <div />
                  <button
                    onPointerDown={(e) => {
                      e.preventDefault();
                      pressComboDir('UP');
                    }}
                    className="h-14 rounded-xl bg-[#141A26] hover:bg-slate-800 active:bg-[#E10600] border-2 border-slate-600 text-white font-mono-num font-black text-xl cursor-pointer touch-gamepad-btn flex flex-col items-center justify-center"
                  >
                    <span>↑</span>
                    <span className="text-[9px] text-slate-400">Z</span>
                  </button>
                  <div />
                  <button
                    onPointerDown={(e) => {
                      e.preventDefault();
                      pressComboDir('LEFT');
                    }}
                    className="h-14 rounded-xl bg-[#141A26] hover:bg-slate-800 active:bg-[#E10600] border-2 border-slate-600 text-white font-mono-num font-black text-xl cursor-pointer touch-gamepad-btn flex flex-col items-center justify-center"
                  >
                    <span>←</span>
                    <span className="text-[9px] text-slate-400">Q</span>
                  </button>
                  <button
                    onPointerDown={(e) => {
                      e.preventDefault();
                      pressComboDir('DOWN');
                    }}
                    className="h-14 rounded-xl bg-[#141A26] hover:bg-slate-800 active:bg-[#E10600] border-2 border-slate-600 text-white font-mono-num font-black text-xl cursor-pointer touch-gamepad-btn flex flex-col items-center justify-center"
                  >
                    <span>↓</span>
                    <span className="text-[9px] text-slate-400">S</span>
                  </button>
                  <button
                    onPointerDown={(e) => {
                      e.preventDefault();
                      pressComboDir('RIGHT');
                    }}
                    className="h-14 rounded-xl bg-[#141A26] hover:bg-slate-800 active:bg-[#E10600] border-2 border-slate-600 text-white font-mono-num font-black text-xl cursor-pointer touch-gamepad-btn flex flex-col items-center justify-center"
                  >
                    <span>→</span>
                    <span className="text-[9px] text-slate-400">D</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Reward Summary Toast */}
        {lastOutcome && (
          <div className="bg-emerald-500/10 border border-emerald-500/40 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Award className="w-6 h-6 text-amber-400 shrink-0" />
              <div>
                <div className="text-sm font-bold text-white">{lastOutcome.scoreLabel}</div>
                <div className="text-xs text-emerald-300 font-mono-num">
                  {state.mode === 'driver'
                    ? `+${lastOutcome.xpBonus} XP${lastOutcome.statBoost ? ` • +1 PERMANENT (${lastOutcome.statBoost})` : ''}`
                    : `${lastOutcome.pitCrewBoost ? `+${lastOutcome.pitCrewBoost} Équipe Stands ` : ''}${
                        lastOutcome.chassisBoost ? `+${lastOutcome.chassisBoost} Châssis ` : ''
                      }• +${lastOutcome.teamTrustBonus ?? 1} Confiance`}
                </div>
              </div>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          </div>
        )}
      </div>

      {/* Collapsible Guide (saves vertical space on phone) */}
      <details className="bg-[#11151E] border border-slate-800 rounded-xl p-3.5">
        <summary className="font-display font-bold text-xs uppercase text-slate-300 flex items-center gap-2 cursor-pointer list-none">
          <HelpCircle className="w-4 h-4 text-sky-400" />
          <span>Guide : Notation GP, Entraînement & Ingénieur</span>
        </summary>
        <div className="grid md:grid-cols-3 gap-3 text-xs text-slate-300 mt-3 pt-3 border-t border-slate-800">
          <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3 space-y-1">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[#E10600]" /> Note Presse GP (/10)
            </div>
            <p className="text-slate-400">
              Qualif (20%), Course (38%), Racecraft (16%), Propreté (12%) et Duel Coéquipier (14%).
            </p>
          </div>
          <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3 space-y-1">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" /> Bonus Récompensés / GP
            </div>
            <p className="text-slate-400">
              Chaque mini-jeu donne son bonus 1 fois par GP, puis reste jouable en mode libre.
            </p>
          </div>
          <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3 space-y-1">
            <div className="font-bold text-white">🎧 Complicité Ingénieur</div>
            <p className="text-slate-400">
              En Pilote, dépasse 68/100 avec ton ingénieur en EL pour révéler les zones vertes exactes !
            </p>
          </div>
        </div>
      </details>
    </div>
  );
};
