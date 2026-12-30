export class Pacer {
  private next = -Infinity;

  constructor(private readonly shortestInterval: number, private readonly largestShare: number) {}

  due(now: number): boolean {
    return now >= this.next;
  }

  ran(now: number, cost: number): void {
    this.next = now + Math.max(this.shortestInterval, cost / this.largestShare);
  }
}
