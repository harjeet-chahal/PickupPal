import { describe, it, expect } from "vitest";
import { balanceTeams, isBalanced, getTeamAverage, type Player } from "./teamBalance";

describe("balanceTeams", () => {
    it("should return empty teams for empty input", () => {
        const result = balanceTeams([]);
        expect(result.teamA).toHaveLength(0);
        expect(result.teamB).toHaveLength(0);
        expect(result.skillDiff).toBe(0);
    });

    it("should put single player in team A", () => {
        const players: Player[] = [{ id: "1", name: "Alice", skillLevel: 5 }];
        const result = balanceTeams(players);
        expect(result.teamA).toHaveLength(1);
        expect(result.teamB).toHaveLength(0);
        expect(result.teamASkill).toBe(5);
    });

    it("should balance two players of equal skill", () => {
        const players: Player[] = [
            { id: "1", name: "Alice", skillLevel: 5 },
            { id: "2", name: "Bob", skillLevel: 5 },
        ];
        const result = balanceTeams(players);
        expect(result.teamA).toHaveLength(1);
        expect(result.teamB).toHaveLength(1);
        expect(result.skillDiff).toBe(0);
    });

    it("should balance four players correctly", () => {
        const players: Player[] = [
            { id: "1", name: "Alice", skillLevel: 10 },
            { id: "2", name: "Bob", skillLevel: 8 },
            { id: "3", name: "Charlie", skillLevel: 6 },
            { id: "4", name: "Diana", skillLevel: 4 },
        ];
        const result = balanceTeams(players);

        // Greedy: 10 -> A, 8 -> B, 6 -> B (now 14), 4 -> A (now 14)
        expect(result.teamA).toHaveLength(2);
        expect(result.teamB).toHaveLength(2);
        expect(result.skillDiff).toBe(0);
    });

    it("should handle odd number of players", () => {
        const players: Player[] = [
            { id: "1", name: "Alice", skillLevel: 9 },
            { id: "2", name: "Bob", skillLevel: 7 },
            { id: "3", name: "Charlie", skillLevel: 5 },
        ];
        const result = balanceTeams(players);

        // Greedy: 9 -> A (9), 7 -> B (7), 5 -> B (12)
        expect(result.teamA).toHaveLength(1);
        expect(result.teamB).toHaveLength(2);
        expect(result.skillDiff).toBe(3);
    });

    it("should produce reasonably balanced teams for 10 players", () => {
        const players: Player[] = [
            { id: "1", name: "P1", skillLevel: 10 },
            { id: "2", name: "P2", skillLevel: 9 },
            { id: "3", name: "P3", skillLevel: 8 },
            { id: "4", name: "P4", skillLevel: 7 },
            { id: "5", name: "P5", skillLevel: 6 },
            { id: "6", name: "P6", skillLevel: 5 },
            { id: "7", name: "P7", skillLevel: 4 },
            { id: "8", name: "P8", skillLevel: 3 },
            { id: "9", name: "P9", skillLevel: 2 },
            { id: "10", name: "P10", skillLevel: 1 },
        ];
        const result = balanceTeams(players);

        expect(result.teamA).toHaveLength(5);
        expect(result.teamB).toHaveLength(5);
        // Total skill = 55, each team should be close to 27.5
        // Greedy produces: A = 10+7+6+3+2 = 28, B = 9+8+5+4+1 = 27
        expect(result.skillDiff).toBeLessThanOrEqual(1);
        expect(isBalanced(result)).toBe(true);
    });

    it("should work with all same skill levels", () => {
        const players: Player[] = [
            { id: "1", name: "P1", skillLevel: 5 },
            { id: "2", name: "P2", skillLevel: 5 },
            { id: "3", name: "P3", skillLevel: 5 },
            { id: "4", name: "P4", skillLevel: 5 },
        ];
        const result = balanceTeams(players);

        expect(result.teamA).toHaveLength(2);
        expect(result.teamB).toHaveLength(2);
        expect(result.skillDiff).toBe(0);
    });
});

describe("getTeamAverage", () => {
    it("should return 0 for empty team", () => {
        expect(getTeamAverage([])).toBe(0);
    });

    it("should calculate correct average", () => {
        const team: Player[] = [
            { id: "1", name: "Alice", skillLevel: 10 },
            { id: "2", name: "Bob", skillLevel: 6 },
        ];
        expect(getTeamAverage(team)).toBe(8);
    });
});

describe("isBalanced", () => {
    it("should return true for perfectly balanced teams", () => {
        const result = balanceTeams([
            { id: "1", name: "A", skillLevel: 5 },
            { id: "2", name: "B", skillLevel: 5 },
        ]);
        expect(isBalanced(result)).toBe(true);
    });

    it("should return true for reasonably balanced teams", () => {
        const result = balanceTeams([
            { id: "1", name: "A", skillLevel: 10 },
            { id: "2", name: "B", skillLevel: 9 },
            { id: "3", name: "C", skillLevel: 8 },
            { id: "4", name: "D", skillLevel: 7 },
        ]);
        // 10+7=17, 9+8=17, diff=0
        expect(isBalanced(result)).toBe(true);
    });

    it("should return false for unbalanced teams with strict threshold", () => {
        const result = {
            teamA: [{ id: "1", name: "A", skillLevel: 10 }],
            teamB: [{ id: "2", name: "B", skillLevel: 2 }],
            teamASkill: 10,
            teamBSkill: 2,
            skillDiff: 8,
        };
        // 8/12 = 66.7% diff
        expect(isBalanced(result, 20)).toBe(false);
    });
});
