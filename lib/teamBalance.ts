/**
 * Team Balancing Algorithm
 * 
 * Uses a greedy approach to balance teams by skill level.
 * Players are sorted by skill (highest first), then alternately assigned
 * to the team with the lower total skill.
 */

export interface Player {
    id: string;
    name: string | null;
    skillLevel: number;
}

export interface TeamAssignment {
    teamA: Player[];
    teamB: Player[];
    teamASkill: number;
    teamBSkill: number;
    skillDiff: number;
}

/**
 * Greedy team balancing algorithm
 * 
 * 1. Sort players by skill (descending)
 * 2. For each player, assign to the team with lower total skill
 * 
 * This produces reasonably balanced teams in O(n log n) time.
 * For small team sizes (typical pickup games), this is optimal.
 */
export function balanceTeams(players: Player[]): TeamAssignment {
    if (players.length === 0) {
        return {
            teamA: [],
            teamB: [],
            teamASkill: 0,
            teamBSkill: 0,
            skillDiff: 0,
        };
    }

    // Sort by skill descending
    const sorted = [...players].sort((a, b) => b.skillLevel - a.skillLevel);

    const teamA: Player[] = [];
    const teamB: Player[] = [];
    let teamASkill = 0;
    let teamBSkill = 0;

    // Greedy assignment: add to the team with lower total skill
    for (const player of sorted) {
        if (teamASkill <= teamBSkill) {
            teamA.push(player);
            teamASkill += player.skillLevel;
        } else {
            teamB.push(player);
            teamBSkill += player.skillLevel;
        }
    }

    return {
        teamA,
        teamB,
        teamASkill,
        teamBSkill,
        skillDiff: Math.abs(teamASkill - teamBSkill),
    };
}

/**
 * Calculate the average skill level of a team
 */
export function getTeamAverage(team: Player[]): number {
    if (team.length === 0) return 0;
    const total = team.reduce((sum, p) => sum + p.skillLevel, 0);
    return total / team.length;
}

/**
 * Validate that teams are reasonably balanced
 * Returns true if the skill difference is within acceptable bounds
 * 
 * For pickup games, a max diff of ~20% of total skill is acceptable
 */
export function isBalanced(
    assignment: TeamAssignment,
    maxDiffPercent: number = 20
): boolean {
    const totalSkill = assignment.teamASkill + assignment.teamBSkill;
    if (totalSkill === 0) return true;

    const diffPercent = (assignment.skillDiff / totalSkill) * 100;
    return diffPercent <= maxDiffPercent;
}
