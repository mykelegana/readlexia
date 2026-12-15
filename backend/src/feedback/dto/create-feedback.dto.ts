import { IsEmail, IsIn, IsOptional, IsString, IsUUID, Length, MaxLength } from 'class-validator';
import { NormalizeEmail, Trim } from '../../common/validation';
import { FEEDBACK_CATEGORIES, FeedbackCategory } from '../feedback.entity';

export class CreateFeedbackDto {
  /** Generated on the phone, so a retry after a lost response is stored only once. */
  @IsUUID()
  id!: string;

  @IsIn(FEEDBACK_CATEGORIES)
  category!: FeedbackCategory;

  @Trim()
  @IsString()
  @Length(1, 2000)
  message!: string;

  /** Optional address for a reply. Only stored if the user types it in. */
  @IsOptional()
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  replyEmail?: string;
}
