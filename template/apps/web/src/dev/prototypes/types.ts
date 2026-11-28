import type { ComponentType } from "react";

export interface PrototypeVariant {
  readonly id: string;
  readonly name: string;
  /** One line: what this direction optimizes for and what it gives up. */
  readonly tradeoff: string;
  readonly Component: ComponentType;
}

export interface Prototype {
  readonly title: string;
  readonly brief: string;
  readonly variants: readonly PrototypeVariant[];
}

export interface PrototypeModule {
  readonly prototype: Prototype;
}
