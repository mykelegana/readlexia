import { Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthUser } from '../auth/auth-user';
import { MaybeCurrentUser } from '../common/decorators/current-user.decorator';
import { OptionalAuth } from '../common/decorators/public.decorator';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { FeedbackReceipt, FeedbackService } from './feedback.service';

export const FEEDBACK_LIMIT = { limit: 5, ttl: 60 * 60_000 } as const;

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  /** Works for guests. A signed-in user's feedback is linked to their account. */
  @OptionalAuth()
  @Throttle({ default: FEEDBACK_LIMIT })
  @Post()
  create(
    @Body() body: CreateFeedbackDto,
    @MaybeCurrentUser() user: AuthUser | null,
  ): Promise<FeedbackReceipt> {
    return this.feedback.create(body, user?.id ?? null);
  }
}
