import { RepairFeedbackController } from './feedback/feedback.controller';
import { RepairFeedbackService } from './feedback/feedback.service';
import { Module } from '@nestjs/common';

import { RepairsController } from './repairs.controller';
import { RepairsService } from './repairs.service';

import { RepairCaseNumberService } from './services/repair-case-number.service';
import { RepairStatusService } from './services/repair-status.service';

@Module({
  controllers: [RepairsController, RepairFeedbackController],

  providers: [RepairFeedbackService, RepairsService, RepairCaseNumberService, RepairStatusService],

  exports: [RepairsService],
})
export class RepairsModule {}
