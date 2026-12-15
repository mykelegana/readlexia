import { PasswordResetCode } from '../auth/entities/password-reset-code.entity';
import { RefreshToken } from '../auth/entities/refresh-token.entity';
import { Skill } from '../content/skill.entity';
import { WordBankItem } from '../content/word-bank-item.entity';
import { Feedback } from '../feedback/feedback.entity';
import { ExerciseAttempt } from '../progress/exercise-attempt.entity';
import { GeneratedPassage } from '../progress/generated-passage.entity';
import { ReadingSettings } from '../progress/reading-settings.entity';
import { ReviewItem } from '../progress/review-item.entity';
import { SkillMastery } from '../progress/skill-mastery.entity';
import { User } from '../users/user.entity';

export const ENTITIES = [
  User,
  ReadingSettings,
  Skill,
  WordBankItem,
  ExerciseAttempt,
  SkillMastery,
  ReviewItem,
  GeneratedPassage,
  Feedback,
  RefreshToken,
  PasswordResetCode,
];
