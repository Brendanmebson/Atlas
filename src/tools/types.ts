export type Format = 'money' | 'price' | 'percent' | 'share' | 'number' | 'coins' | 'sats';

export interface ToolRow {
  label: string;
  value: number;
  format: Format;
  tone?: 'gain' | 'loss';
}

export interface ChartPoint {
  x: number | string;
  y: number;
}

export interface ChartSeries {
  name: string;
  points: ChartPoint[];
}

export interface ToolChart {
  kind: 'line' | 'area' | 'bar';
  stacked?: boolean;
  title: string;
  xLabel?: string;
  yFormat: Format;
  series: ChartSeries[];
}

export type TableCell = number | string;

export interface ToolTable {
  title: string;
  columns: { label: string; format?: Format; tone?: boolean }[];
  rows: TableCell[][];
}

export interface ToolHeadline {
  label: string;
  value: number;
  format: Format;
  tone?: 'gain' | 'loss';
  caption?: string;
}

export interface ToolResult {
  /** Set instead of results when the inputs cannot be used. Says what to fix. */
  problem?: string;
  headline?: ToolHeadline;
  rows: ToolRow[];
  charts?: ToolChart[];
  tables?: ToolTable[];
  /** Plain-language takeaways, written from the numbers. */
  insights?: string[];
  note?: string;
}

export type ToolInputs = Record<string, number>;

/** `coins` holds the symbols of the coins picked in each picker slot, when the tool has more than one. */
export type ToolCompute = (inputs: ToolInputs, coins?: string[]) => ToolResult | null;

export type ToolCategory = 'Position and risk' | 'Returns' | 'Staking and yield' | 'Converters' | 'Market' | 'Advanced';

export interface ToolField {
  name: string;
  label: string;
  defaultValue: number;
  step?: number;
  min?: number;
  max?: number;
  help?: string;
  /** Shown as a heading above this field and the ones after it, until the next group. */
  group?: string;
  /** When set, the field is a dropdown and its value is the chosen option's number. */
  options?: { value: number; label: string }[];
  /** Adds a slider between these two values, so the result can be explored by dragging. */
  range?: [number, number];
  /** Filled from the coin picked in "Start from a coin". `scale` multiplies it, for example 0.9 for a stop 10% below the price. */
  fill?: { source: CoinSource; scale?: number; slot?: number };
}

export type CoinSource = 'price' | 'circulating' | 'totalSupply' | 'marketCap' | 'marketTotal';

/** Which of the user's tracker data a tool can import. */
export type TrackerFillKind = 'lots' | 'holdings' | 'position' | 'start-value' | 'trading-pattern';

export interface ToolPreset {
  label: string;
  values: Record<string, number>;
}

export interface ToolMeta {
  id: string;
  name: string;
  category: ToolCategory;
  description: string;
  fields: ToolField[];
  /** Labels for the coin pickers, one per slot, when a tool compares several coins. */
  coinSlots?: string[];
  /** Field label templates. `{0}` and `{1}` become the symbols picked in slot 0 and 1; used once every slot it names is picked. */
  labelTemplates?: Record<string, string>;
  tracker?: TrackerFillKind;
  /** One-click example inputs. */
  presets?: ToolPreset[];
}
