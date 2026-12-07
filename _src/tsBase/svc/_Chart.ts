/** SVG 統計圖；每張圖使用獨立 div，options 採 Frappe Charts 格式。 */
export class _Chart {
    static rainbowColors = ['#F32E37', '#EABE37', '#89E926', '#22E352', '#2FE5E8', '#295AE7', '#8828EE', '#E629B7'];
    private static charts = new Map<HTMLElement, ChartType>();
    private static nowChart: ChartType | null = null;

    private static show(type: ChartKind, element: HTMLElement, dto: ChartDto,
        legend = true, horizontal = false): ChartType {
        if (!element || element instanceof HTMLCanvasElement)
            throw new Error('Frappe Charts 需要獨立的 div 容器，不能使用 canvas。');
        const FrappeChart = window['frappe-charts']?.Chart;
        if (!FrappeChart)
            throw new Error('請先載入 /ext/frappe-charts-2.3.0.min.js 與 /ext/frappe-charts-2.3.0.min.css。');
        const datasets: ChartDataset[] = dto.datasets ?? [{ name: dto.title || '', values: dto.values ?? [] }];
        const options: ChartOptions = {
            title: dto.title || '', height: 300, colors: [..._Chart.rainbowColors],
            showLegend: legend, animate: false, ...dto.options, type,
            data: { labels: [...(dto.labels ?? [])], datasets },
        };
        if (horizontal) options.barOptions = { ...options.barOptions, horizontal: true };
        // Pie / Donut 自帶百分比；formatter 讓 tooltip 同時顯示原始值。
        if (type === 'pie' || type === 'donut') options.tooltipOptions = {
            formatTooltipY: value => String(value), ...options.tooltipOptions,
        };
        _Chart.charts.get(element)?.destroy();
        const chart = new FrappeChart(element, options);
        const destroy = chart.destroy.bind(chart);
        let destroyed = false;
        chart.destroy = () => {
            if (destroyed) return;
            destroyed = true;
            destroy();
            if (_Chart.charts.get(element) === chart) {
                _Chart.charts.delete(element);
                element.replaceChildren();
            }
            if (_Chart.nowChart === chart) _Chart.nowChart = null;
        };
        _Chart.charts.set(element, chart);
        return chart;
    }
    static line(element: HTMLElement, dto: ChartDto): ChartType {
        return _Chart.show('line', element, dto, false);
    }
    static hbar(element: HTMLElement, dto: ChartDto): ChartType {
        return _Chart.show('bar', element, dto, false, true);
    }
    static pie(element: HTMLElement, dto: ChartDto): ChartType {
        return _Chart.show('pie', element, dto);
    }
    static doughnut(element: HTMLElement, dto: ChartDto): ChartType {
        return _Chart.show('donut', element, dto);
    }
    static groupLine(element: HTMLElement, dto: ChartDto): ChartType {
        return _Chart.show('line', element, dto);
    }
    static groupBar(element: HTMLElement, dto: ChartDto): ChartType {
        return _Chart.show('bar', element, dto);
    }
    static drawLine(elementId: string, labels: string[], values: number[], color: string): void {
        _Chart.nowChart?.destroy();
        _Chart.nowChart = _Chart.line(document.getElementById(elementId), {
            labels, values, options: { colors: [color] },
        });
    }
    static initPie(element: HTMLElement, labels: string[], values: number[],
        colors: string[], options?: ChartOptions): ChartType {
        return _Chart.pie(element, { labels, values, options: { colors, ...options } });
    }
    static destroyWithin(container: Element): void {
        for (const [element, chart] of _Chart.charts) {
            if (element === container || container.contains(element)) chart.destroy();
        }
    }
}
window._Chart = _Chart;
