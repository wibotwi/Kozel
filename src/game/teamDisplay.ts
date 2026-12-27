import { Language, Team, TeamColor } from './types';

export interface TeamDisplay {
  teamAName: string;
  teamBName: string;
  teamAColor: string;
  teamBColor: string;
  teamASuits: string;
  teamBSuits: string;
}

export const RED_TEAM_COLOR = '#D9434F';
export const BLACK_TEAM_COLOR = '#7D8D9C';

export function getTeamDisplay(
  playerTeamColor: TeamColor,
  language: Language
): TeamDisplay {
  const redName = language === 'ru' ? 'Красные' : 'Reds';
  const blackName = language === 'ru' ? 'Чёрные' : 'Blacks';

  if (playerTeamColor === 'black') {
    return {
      teamAName: blackName,
      teamBName: redName,
      teamAColor: BLACK_TEAM_COLOR,
      teamBColor: RED_TEAM_COLOR,
      teamASuits: '♠♣',
      teamBSuits: '♥♦',
    };
  }

  return {
    teamAName: redName,
    teamBName: blackName,
    teamAColor: RED_TEAM_COLOR,
    teamBColor: BLACK_TEAM_COLOR,
    teamASuits: '♥♦',
    teamBSuits: '♠♣',
  };
}

export function getTeamName(
  team: Team,
  playerTeamColor: TeamColor,
  language: Language
): string {
  const d = getTeamDisplay(playerTeamColor, language);
  return team === 'A' ? d.teamAName : d.teamBName;
}
