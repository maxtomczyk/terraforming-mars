<template>
  <div class="victory-point-chart-container">
    <canvas :id="id"></canvas>
  </div>
</template>
<script lang="ts">
import {defineComponent} from 'vue';
import {Chart, registerables} from 'chart.js';
import {Color} from '@/common/Color';
import {translateText} from '@/client/directives/i18n';

Chart.register(...registerables);
// The font and the colors of the text and lines are those of the panel around the chart, see `desktop.less`.
Chart.defaults.font.size = 15;
Chart.defaults.font.family = 'Prototype, Arial, sans-serif';
Chart.defaults.color = '#d9b3a8';
const GRID_COLOR = '#6b3a47';
const MINOR_GRID_COLOR = '#432030';

/** The player colors of `desktop.less`. */
const COLOR_CODES: Record<Color, string> = {
  ['red']: '#ff6a4d',
  ['yellow']: 'rgb(170, 170, 0)',
  ['green']: '#7ddc8b',
  ['black']: 'rgb(170, 170, 170)',
  ['blue']: '#6f9dff',
  ['purple']: '#cf9bff',
  ['orange']: 'rgb(236, 113, 12)',
  ['pink']: 'rgb(245, 116, 187)',
  ['turquoise']: 'rgb(30, 200, 190)',
  ['clear']: 'rgb(205, 228, 246)',

  // Not actual player colors
  ['neutral']: '',
  ['bronze']: '',
};

interface ChartDataSet {
  label: string,
  data: ReadonlyArray<number>,
  fill: boolean,
  backgroundColor: string,
  borderColor: string,
  tension: number,
  pointRadius: number,
}

export type DataSet = {
  label: string;
  data: ReadonlyArray<number>,
  color: Color,
};

export default defineComponent({
  name: 'VictoryPointChart',
  props: {
    datasets: {
      type: Array as () => ReadonlyArray<DataSet>,
      required: true,
    },
    generation: {
      type: Number,
      required: true,
    },
    animation: {
      type: Boolean,
    },
    id: {
      type: String,
      required: true,
    },
    yAxisLabel: {
      type: String,
      required: false,
      default: 'Victory Points',
    },
  },
  methods: {
    getLabels: function(): Array<number> {
      return Array.from({length: this.generation}, (_, index) => index + 1);
    },
    getAllPlayerDataSet: function(): Array<ChartDataSet> {
      return this.datasets.map((dataset) => {
        return {
          label: dataset.label,
          data: dataset.data,
          fill: false,
          backgroundColor: COLOR_CODES[dataset.color],
          borderColor: COLOR_CODES[dataset.color],
          tension: 0.1,
          pointRadius: 4,
        };
      });
    },
    renderChart: function(): void {
      const ctx = document.getElementById(this.id) as HTMLCanvasElement;
      if (ctx !== null) {
        new Chart(ctx, {
          type: 'line',
          data: {
            labels: this.getLabels(),
            datasets: this.getAllPlayerDataSet(),
          },
          options: {
            animation: {
              duration: this.animation ? 1000 : 0,
              easing: 'linear',
            },
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: {
                title: {text: translateText(this.yAxisLabel), display: true},
                grid: {
                  color: (ctx) => {
                    return ctx.tick.value % 10 === 0 ? GRID_COLOR : MINOR_GRID_COLOR;
                  },
                },
                beginAtZero: true,
                ticks: {
                  autoSkip: false,
                  stepSize: 5,
                  callback: (value: string | number) => {
                    // I don't know what to do when it's of string type yet, so this just ensures it's displayed.
                    if (typeof(value) === 'string') {
                      return value;
                    }
                    return value % 10 === 0 ? value : '';
                  },
                },
              },
              x: {
                title: {text: translateText('Generation'), display: true},
                grid: {color: MINOR_GRID_COLOR},
                offset: true,
              },
            },
          },
        });
      }
    },
  },
  mounted() {
    this.renderChart();
  },
});
</script>
