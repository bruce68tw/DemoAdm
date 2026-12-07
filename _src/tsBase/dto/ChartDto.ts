class ChartDto {
    labels?: string[];
    values?: number[];
    datasets?: ChartDataset[];
    title?: string;
    options?: ChartOptions;
}
window.ChartDto = ChartDto;
