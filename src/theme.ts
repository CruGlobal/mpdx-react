import {
  PaletteColor,
  PaletteColorOptions,
  createTheme,
} from '@mui/material/styles';

const defaultTheme = createTheme();

// https://www.cru.org/brand/color/
const cruColors = {
  lemon: '#FFE378',
  yellow: '#FFD000',
  orange: '#F08020',
  vermilion: '#D34400',
  rose: '#FFB4C8',
  pink: '#EA657F',
  cerise: '#C23C49',
  ruby: '#991313',
  sky: '#89EFF7',
  cyan: '#00C0D8',
  turquoise: '#007890',
  navy: '#1F1F47',
  mint: '#88E4B6',
  green: '#24C976',
  moss: '#476052',
  oliveDrab: '#2E3A33',
  white: '#FFFFFF',
  gray: '#F0EFEE',
  graphite: '#565652',
  black: '#000000',
};

const statusColors = {
  success: cruColors.green,
  warning: cruColors.vermilion,
  danger: cruColors.ruby,
};

const mpdxColors = {
  green: '#00CA99',
  blue: '#05699B',
  blueLight: '#e7f2f7',
  yellow: '#FFF5CD',
  gray: '#DCDCDC',
  grayDark: '#383F43',
  grayMedium: '#9C9FA1',
  grayLight: '#EBECEC',
};

const chartColors = {
  blue: '#00C0D8',
  green: '#88E4B6',
  pink: '#EA657F',
  orange: '#F08020',
  gray: '#565652',
  blueLight: '#BBDEFB',
  black: '#000000',
  blueDark: '#007890',
  // Income vs expenses bars, with a darker average line for contributions.
  // Far apart in lightness so color-blind users can tell the bars apart.
  contributions: '#43A047',
  contributionsDark: '#1B5E20',
  expenses: '#B71C1C',
};

const chipColors = {
  yellowDark: '#FFC107',
  yellowLight: '#FFF8E1',
  blueDark: '#2196F3',
  blueLight: '#E3F2FD',
  greenDark: '#4CAF50',
  greenLight: '#E8F5E9',
  grayDark: '#9E9E9E',
  grayLight: '#FAFAFA',
  redDark: '#F44336',
  redLight: '#FEEBEE',
};

const progressBarColors = {
  yellow: '#F9B625',
  orange: '#DD7D1A',
  gray: '#808080',
};

// https://material-ui.com/customization/palette/#adding-new-colors
declare module '@mui/material/styles' {
  interface Palette {
    lemon: PaletteColor;
    yellow: PaletteColor;
    orange: PaletteColor;
    vermilion: PaletteColor;
    rose: PaletteColor;
    pink: PaletteColor;
    cerise: PaletteColor;
    ruby: PaletteColor;
    sky: PaletteColor;
    cyan: PaletteColor;
    turquoise: PaletteColor;
    navy: PaletteColor;
    mint: PaletteColor;
    green: PaletteColor;
    moss: PaletteColor;
    oliveDrab: PaletteColor;
    white: PaletteColor;
    gray: PaletteColor;
    graphite: PaletteColor;
    black: PaletteColor;
    mpdxGreen: PaletteColor;
    mpdxBlue: PaletteColor;
    mpdxYellow: PaletteColor;
    mpdxGray: PaletteColor;
    mpdxGrayLight: PaletteColor;
    mpdxGrayMedium: PaletteColor;
    mpdxGrayDark: PaletteColor;
    progressBarYellow: PaletteColor;
    progressBarOrange: PaletteColor;
    progressBarGray: PaletteColor;
    statusSuccess: PaletteColor;
    statusWarning: PaletteColor;
    statusDanger: PaletteColor;
    chartBlue: PaletteColor;
    chartGreen: PaletteColor;
    chartPink: PaletteColor;
    chartOrange: PaletteColor;
    chartGray: PaletteColor;
    chartBlueLight: PaletteColor;
    chartBlack: PaletteColor;
    chartBlueDark: PaletteColor;
    chartContributions: PaletteColor;
    chartExpenses: PaletteColor;
    chipYellowDark: PaletteColor;
    chipYellowLight: PaletteColor;
    chipBlueDark: PaletteColor;
    chipBlueLight: PaletteColor;
    chipGreenDark: PaletteColor;
    chipGreenLight: PaletteColor;
    chipGrayDark: PaletteColor;
    chipGrayLight: PaletteColor;
    chipRedDark: PaletteColor;
    chipRedLight: PaletteColor;
  }
  interface PaletteOptions {
    lemon: PaletteColorOptions;
    yellow: PaletteColorOptions;
    orange: PaletteColorOptions;
    vermilion: PaletteColorOptions;
    rose: PaletteColorOptions;
    pink: PaletteColorOptions;
    cerise: PaletteColorOptions;
    ruby: PaletteColorOptions;
    sky: PaletteColorOptions;
    cyan: PaletteColorOptions;
    turquoise: PaletteColorOptions;
    navy: PaletteColorOptions;
    mint: PaletteColorOptions;
    green: PaletteColorOptions;
    moss: PaletteColorOptions;
    oliveDrab: PaletteColorOptions;
    white: PaletteColorOptions;
    gray: PaletteColorOptions;
    graphite: PaletteColorOptions;
    black: PaletteColorOptions;
    mpdxGreen: PaletteColorOptions;
    mpdxBlue: PaletteColorOptions;
    mpdxYellow: PaletteColorOptions;
    mpdxGray: PaletteColorOptions;
    mpdxGrayLight: PaletteColorOptions;
    mpdxGrayMedium: PaletteColorOptions;
    mpdxGrayDark: PaletteColorOptions;
    progressBarYellow: PaletteColorOptions;
    progressBarOrange: PaletteColorOptions;
    progressBarGray: PaletteColorOptions;
    statusSuccess: PaletteColorOptions;
    statusWarning: PaletteColorOptions;
    statusDanger: PaletteColorOptions;
    chartBlue: PaletteColorOptions;
    chartGreen: PaletteColorOptions;
    chartPink: PaletteColorOptions;
    chartOrange: PaletteColorOptions;
    chartGray: PaletteColorOptions;
    chartBlueLight: PaletteColorOptions;
    chartBlack: PaletteColorOptions;
    chartBlueDark: PaletteColorOptions;
    chartContributions: PaletteColorOptions;
    chartExpenses: PaletteColorOptions;
    chipYellowDark: PaletteColorOptions;
    chipYellowLight: PaletteColorOptions;
    chipBlueDark: PaletteColorOptions;
    chipBlueLight: PaletteColorOptions;
    chipGreenDark: PaletteColorOptions;
    chipGreenLight: PaletteColorOptions;
    chipGrayDark: PaletteColorOptions;
    chipGrayLight: PaletteColorOptions;
    chipRedDark: PaletteColorOptions;
    chipRedLight: PaletteColorOptions;
  }
}

const theme = createTheme({
  typography: {
    fontFamily: "'Source Sans Pro', sans-serif",
  },
  palette: {
    primary: {
      dark: mpdxColors.grayDark,
      main: mpdxColors.blue,
    },
    secondary: {
      main: cruColors.yellow,
      dark: mpdxColors.grayMedium,
    },
    text: {
      primary: mpdxColors.grayDark,
      secondary: mpdxColors.grayMedium,
    },
    lemon: { main: cruColors.lemon },
    yellow: { main: cruColors.yellow },
    orange: { main: cruColors.orange },
    vermilion: { main: cruColors.vermilion },
    rose: { main: cruColors.rose },
    pink: { main: cruColors.pink },
    cerise: { main: cruColors.cerise },
    ruby: { main: cruColors.ruby },
    sky: { main: cruColors.sky },
    cyan: { main: cruColors.cyan },
    turquoise: { main: cruColors.turquoise },
    navy: { main: cruColors.navy },
    mint: { main: cruColors.mint },
    green: { main: cruColors.green },
    moss: { main: cruColors.moss },
    oliveDrab: { main: cruColors.oliveDrab },
    white: { main: cruColors.white },
    gray: { main: cruColors.gray },
    graphite: { main: cruColors.graphite },
    black: { main: cruColors.black },

    mpdxGreen: {
      main: mpdxColors.green,
    },
    mpdxBlue: {
      main: mpdxColors.blue,
      light: mpdxColors.blueLight,
    },
    mpdxYellow: {
      main: mpdxColors.yellow,
    },
    mpdxGray: {
      main: mpdxColors.gray,
    },
    mpdxGrayDark: {
      main: mpdxColors.grayDark,
    },
    mpdxGrayMedium: {
      main: mpdxColors.grayMedium,
    },
    mpdxGrayLight: {
      main: mpdxColors.grayLight,
    },
    progressBarYellow: {
      main: progressBarColors.yellow,
    },
    progressBarOrange: {
      main: progressBarColors.orange,
    },
    progressBarGray: {
      main: progressBarColors.gray,
    },
    statusSuccess: {
      main: statusColors.success,
    },
    statusWarning: {
      main: statusColors.warning,
    },
    statusDanger: {
      main: statusColors.danger,
    },
    chartBlue: {
      main: chartColors.blue,
    },
    chartGreen: {
      main: chartColors.green,
    },
    chartPink: {
      main: chartColors.pink,
    },
    chartOrange: {
      main: chartColors.orange,
    },
    chartGray: {
      main: chartColors.gray,
    },
    chartBlueLight: {
      main: chartColors.blueLight,
    },
    chartBlack: {
      main: chartColors.black,
    },
    chartBlueDark: {
      main: chartColors.blueDark,
    },
    chartContributions: {
      main: chartColors.contributions,
      dark: chartColors.contributionsDark,
    },
    chartExpenses: {
      main: chartColors.expenses,
      dark: chartColors.expenses,
    },
    chipYellowDark: {
      main: chipColors.yellowDark,
    },
    chipYellowLight: {
      main: chipColors.yellowLight,
    },
    chipBlueDark: {
      main: chipColors.blueDark,
    },
    chipBlueLight: {
      main: chipColors.blueLight,
    },
    chipGreenDark: {
      main: chipColors.greenDark,
    },
    chipGreenLight: {
      main: chipColors.greenLight,
    },
    chipGrayDark: {
      main: chipColors.grayDark,
    },
    chipGrayLight: {
      main: chipColors.grayLight,
    },
    chipRedDark: {
      main: chipColors.redDark,
    },
    chipRedLight: {
      main: chipColors.redLight,
    },
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: '10px',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: '16px',
        },
      },
    },
    MuiCardHeader: {
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${mpdxColors.grayLight}`,
        },
        title: {
          fontSize: '1.2rem',
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          padding: defaultTheme.spacing(4),
          [defaultTheme.breakpoints.down('sm')]: {
            padding: defaultTheme.spacing(2),
          },
        },
      },
    },
    MuiCardActions: {
      styleOverrides: {
        root: {
          borderTop: `1px solid ${mpdxColors.grayLight}`,
          justifyContent: 'flex-end',
          [defaultTheme.breakpoints.down('xs')]: {
            justifyContent: 'center',
          },
        },
      },
    },
    MuiLink: {
      styleOverrides: {
        root: {
          cursor: 'pointer',
        },
      },
      defaultProps: { underline: 'hover' },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 700,
        },
      },
    },
    MuiCheckbox: {
      styleOverrides: {
        colorSecondary: {
          color: mpdxColors.grayMedium,
          '&.Mui-checked, &.MuiCheckbox-indeterminate': {
            color: mpdxColors.grayDark,
          },
        },
      },
    },
    MuiCssBaseline: {
      styleOverrides: {
        html: {
          backgroundColor: '#f6f7f9',
        },
        body: {
          backgroundColor: mpdxColors.blue,
          overflowX: 'hidden',
        },
      },
    },
  },
});

export default theme;
