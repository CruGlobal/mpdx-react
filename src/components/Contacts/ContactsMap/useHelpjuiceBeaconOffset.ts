import { useEffect } from 'react';

export const useHelpjuiceBeaconOffset = (): void => {
  useEffect(() => {
    // Add styles to Helpjuice beacon to move left of Google zoom buttons.
    const beacon = document.querySelector('#helpjuice-widget.bottomRight');
    if (!(beacon instanceof HTMLElement)) {
      return;
    }
    const oldRight = beacon.style.getPropertyValue('right');
    const oldWidgetRight = beacon.style.getPropertyValue('--widget-right');
    beacon.style.setProperty('right', '120px', 'important');
    // helpjuice.css lines the popup up with the button on phones from --widget-right
    beacon.style.setProperty('--widget-right', '120px');
    return () => {
      beacon.style.setProperty('right', oldRight);
      beacon.style.setProperty('--widget-right', oldWidgetRight);
    };
  }, []);
};
