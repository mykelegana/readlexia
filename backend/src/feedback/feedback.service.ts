import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isDuplicateEntryError } from '../common/db-errors';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { Feedback } from './feedback.entity';

export interface FeedbackReceipt {
  id: string;
}

@Injectable()
export class FeedbackService {
  constructor(@InjectRepository(Feedback) private readonly feedback: Repository<Feedback>) {}

  /** Idempotent by id: sending the same feedback twice stores it once. */
  async create(input: CreateFeedbackDto, userId: string | null): Promise<FeedbackReceipt> {
    try {
      await this.feedback.insert({
        id: input.id.toLowerCase(),
        userId,
        category: input.category,
        message: input.message,
        replyEmail: input.replyEmail ?? null,
        status: 'new',
        adminNote: null,
      });
    } catch (error) {
      if (!isDuplicateEntryError(error)) throw error;
    }
    return { id: input.id.toLowerCase() };
  }
}
