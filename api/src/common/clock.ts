import { Injectable } from '@nestjs/common';
import { IsoDate, toDhakaDate } from './dates';

/** The single source of "now". Tests replace it with a fixed clock. */
export abstract class Clock {
  abstract now(): Date;

  todayInDhaka(): IsoDate {
    return toDhakaDate(this.now());
  }
}

@Injectable()
export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}

/** A clock that stays where it is set; used by tests and the browser-test server. */
export class FixedClock extends Clock {
  private instant: Date;

  constructor(iso: string) {
    super();
    this.instant = new Date(iso);
  }

  now(): Date {
    return new Date(this.instant);
  }

  set(iso: string): void {
    this.instant = new Date(iso);
  }
}
