// frappe-charts 2.3.0 未附型別；宣告專案使用的公開 API。
declare module 'frappe-charts' {
    export type ChartKind = 'line' | 'bar' | 'axis-mixed' | 'pie' | 'donut' | 'percentage' | 'heatmap';
    export interface ChartDataset {
        name: string;
        values: number[];
        chartType?: 'line' | 'bar';
    }
    export interface ChartData {
        labels: string[];
        datasets: ChartDataset[];
    }
    export interface ChartOptions {
        type?: ChartKind;
        data?: ChartData;
        title?: string;
        height?: number;
        colors?: string[];
        showLegend?: boolean | number;
        animate?: boolean | number;
        barOptions?: { horizontal?: boolean; stacked?: boolean; [key: string]: unknown };
        tooltipOptions?: { formatTooltipY?: (value: number) => string; [key: string]: unknown };
        [key: string]: unknown;
    }
    export class Chart {
        constructor(parent: HTMLElement | string, options: ChartOptions);
        data: ChartData;
        update(data: ChartData): void;
        destroy(): void;
        export(): void;
    }
}
