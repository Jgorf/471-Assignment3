# Why Are Sea Levels Rising?

## Project description

This interactive visualization helps a general audience explore how global
temperature, ice sheet mass loss, and sea level have changed over time and the effect
of these changes. Climate data can be difficult to interpret when presented in separate charts 
and tables, so the project brings these related measures together to make their long-term patterns 
easier to compare. The visualizations cover 1979–2020.

## Visualizations

- **Global temperature anomalies:** A time-series line chart shows annual
  global temperature anomalies relative to the 1861–1890 average, along with
  annual values and a long-term trend line.
- **Global sea-level rise:** A time-series line chart shows sea-level change in
  millimeters relative to 1979, with annual values and a long-term trend line.
- **Ice-sheet mass loss:** A stacked area chart shows cumulative ice loss from
  Greenland and Antarctica in gigatonnes (Gt), relative to 1979.

Use the year slider or play control to animate the temperature and sea-level
charts through time. Hover over the charts to inspect values; hovering between
the temperature and sea-level charts also highlights the matching year in the
other chart. Hovering is disabled on the temperature and sea-level charts during 
playback.  

## Data

The project combines annual data from three sources:

- Global temperature anomalies from [Our World in Data's temperature
  dataset](https://ourworldindata.org/grapher/climate-change?country=%7EOWID_WRL&metric=temperature_anomaly&long_run_series=na),
  based on HadCRUT5.
- Greenland and Antarctica ice-sheet mass balance data from the
  [Ice Sheet Mass Balance Inter-comparison Exercise (IMBIE)](https://ramadda.data.bas.ac.uk/repository/entry/show?entryid=128c5e33-5224-4197-82f0-19dcc95b80a0).
- Global sea-level data from [Our World in Data](https://ourworldindata.org/grapher/sea-level),
  combining data from Church & White (2011) and the University of Hawaii Sea
  Level Center.

The source datasets use different time intervals, so the quarterly sea-level
and monthly ice-sheet measurements were averaged by year before being combined.
Ice loss and sea-level change are measured relative to their 1979 values, and
the ice-sheet signs are set so positive values represent ice loss. The combined
data is in `data/climate_change.csv`.

## Team members

- Ashley Ajello
- Jeremy Gorfinkel
