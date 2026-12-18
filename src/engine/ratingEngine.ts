import { getCarOverall } from '../data/constants';
import { CompletedRaceSummary, Driver, Team } from '../types/f1';

export interface DriverRaceGrade {
  driverId: string;
  teamId: string;
  overall: number; // 1.0 - 10.0
  qualiScore: number;
  raceScore: number;
  racecraftScore: number;
  cleanScore: number;
  teammateScore: number;
  verdict: string;
}

export function computeRacePressGrades(
  summary: CompletedRaceSummary,
  drivers: Driver[],
  teams: Team[]
): DriverRaceGrade[] {
  const teamRankOrder = [...teams]
    .sort((a, b) => getCarOverall(b.car) - getCarOverall(a.car))
    .map((t) => t.id);

  const totalCars = summary.results.length;
  const clamp = (v: number) => Math.max(1, Math.min(10, +v.toFixed(1)));

  return summary.results
    .map((res) => {
      const teamIdx = Math.max(0, teamRankOrder.indexOf(res.teamId));
      // Expected average position based on car ranking (e.g. #1 team expects ~P2, #6 expects ~P12)
      const expectedPos = Math.min(totalCars, teamIdx * 2 + 1.5);

      // 1. Qualifying score vs car expectation
      const qualiDelta = expectedPos - res.gridPosition;
      const qualiScore = clamp(6.8 + qualiDelta * 0.45 + (res.gridPosition === 1 ? 0.9 : 0));

      // 2. Race finish vs expectation
      const raceDelta = expectedPos - (res.dnf ? totalCars : res.position);
      const raceScore = res.dnf
        ? clamp(3.5 + Math.max(0, expectedPos - res.gridPosition) * 0.2)
        : clamp(
            6.6 +
              raceDelta * 0.48 +
              (res.position === 1 ? 1.2 : res.position <= 3 ? 0.6 : 0) +
              (res.fastestLapBonus ? 0.4 : 0)
          );

      // 3. Racecraft & Overtakes
      const racecraftScore = clamp(6.0 + res.positionsGained * 0.35 + res.overtakesMade * 0.45);

      // 4. Cleanliness (DNF / FIA Penalties)
      const penCost = (res.timePenaltySec ?? 0) * 0.32;
      const cleanScore = clamp((res.dnf ? 4.5 : 9.2) - penCost);

      // 5. Teammate comparison
      const teammateRes = summary.results.find(
        (other) => other.teamId === res.teamId && other.driverId !== res.driverId
      );
      let teammateScore = 7.0;
      if (teammateRes) {
        const tmPos = teammateRes.dnf ? totalCars : teammateRes.position;
        const myPos = res.dnf ? totalCars : res.position;
        teammateScore = clamp(7.0 + (tmPos - myPos) * 0.55);
      }

      const overall = clamp(
        qualiScore * 0.2 +
          raceScore * 0.38 +
          racecraftScore * 0.16 +
          cleanScore * 0.12 +
          teammateScore * 0.14
      );

      let verdict = 'Course solide dans les standards.';
      if (overall >= 9.2) verdict = 'Performance de classe mondiale — pilote du jour !';
      else if (overall >= 8.3) verdict = 'Excellent weekend, rythme et exécution au top.';
      else if (overall >= 7.2) verdict = 'Solide, propre et efficace en piste.';
      else if (overall >= 5.8) verdict = 'Weekend mitigé, quelques dixièmes laissés en route.';
      else verdict = 'Weekend difficile à vite oublier.';

      void drivers;
      return {
        driverId: res.driverId,
        teamId: res.teamId,
        overall,
        qualiScore,
        raceScore,
        racecraftScore,
        cleanScore,
        teammateScore,
        verdict,
      };
    })
    .sort((a, b) => b.overall - a.overall);
}
