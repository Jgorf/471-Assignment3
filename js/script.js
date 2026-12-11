const width = 900;
const height = 560;

const margin = { top: 65, right: 145, bottom: 85, left: 90 };

const plotWidth = width - margin.left - margin.right;
const plotHeight = height - margin.top - margin.bottom;

const colors = {
    greenland: "#347da5",
    antarctica: "#79b8aa",
    seaLevel: "#d66b3d",
    temperature: "#b93333",
};

d3.csv("data/climate_change.csv").then(data => {

    // Prepare the data
    data = data.map(d => ({
        temperature: +d.temp_anomaly_c,
        year: +d.year,
        greenland: +d.greenland_ice_loss_since_1979_gt,
        antarctica: +d.antarctica_ice_loss_since_1979_gt,
        seaLevel: +d.sea_level_rise_since_1979_mm
    }));

    data.sort((a, b) => a.year - b.year);

    let targetYear = 2020;
    let playing = false;
    let timer = null;

    // Chart 1: Global temperature anomaly
    const tempSvg = d3.select("#temperature-chart")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`);

    const tempChart = tempSvg.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    // X and Y scales
    const tempX = d3.scaleLinear()
        .domain(d3.extent(data, d => d.year))
        .range([0, plotWidth]);

    const tempY = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.temperature) * 1.1])
        .nice()
        .range([plotHeight, 0]);

    // Gridlines
    tempChart.append("g")
        .attr("class", "grid")
        .call(
            d3.axisLeft(tempY)
                .ticks(7)
                .tickSize(-plotWidth)
                .tickFormat("")
        );

    // Temperature line
    const tempLine = d3.line()
        .x(d => tempX(d.year))
        .y(d => tempY(d.temperature));

    const tempPath = tempChart.append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", colors.temperature)
        .attr("stroke-width", 3)
        .attr("d", tempLine);

    // Annual data points
    const tempPoints = tempChart.selectAll(".temp-point")
        .data(data)
        .join("circle")
        .attr("class", "temp-point")
        .attr("cx", d => tempX(d.year))
        .attr("cy", d => tempY(d.temperature))
        .attr("r", 3)
        .attr("fill", colors.temperature);

    // Calculate linear regression
    const meanYear = d3.mean(data, d => d.year);
    const meanTemp = d3.mean(data, d => d.temperature);

    const slope = d3.sum(data, d =>
        (d.year - meanYear) * (d.temperature - meanTemp)
    ) / d3.sum(data, d =>
        Math.pow(d.year - meanYear, 2)
    );

    const intercept = meanTemp - slope * meanYear;

    // Long-term trend line
    const tempTrend = tempChart.append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", "#555")
        .attr("stroke-width", 2)
        .attr("stroke-dasharray", "6,5")
        .attr("d", d3.line()
            .x(d => tempX(d.year))
            .y(d => tempY(slope * d.year + intercept))
        );

    // X axis
    tempChart.append("g")
        .attr("class", "axis")
        .attr("transform", `translate(0,${plotHeight})`)
        .call(
            d3.axisBottom(tempX)
                .ticks(9)
                .tickFormat(d3.format("d"))
        );

    // Y axis
    tempChart.append("g")
        .attr("class", "axis")
        .call(
            d3.axisLeft(tempY)
                .ticks(7)
                .tickFormat(d => `${d.toFixed(1)}°`)
        );

    // Axis labels
    tempChart.append("text")
        .attr("class", "axis-label")
        .attr("x", plotWidth / 2)
        .attr("y", plotHeight + 65)
        .attr("text-anchor", "middle")
        .text("Year");

    tempChart.append("text")
        .attr("class", "axis-label")
        .attr("transform", "rotate(-90)")
        .attr("x", -plotHeight / 2)
        .attr("y", -65)
        .attr("text-anchor", "middle")
        .text("Temperature anomaly (°C)");

    // Legend
    const tempLegend = tempSvg.append("g")
        .attr("transform", `translate(${(width - 420) / 2},28)`);

    tempLegend.append("line")
        .attr("x2", 25)
        .attr("stroke", colors.temperature)
        .attr("stroke-width", 3);

    tempLegend.append("text")
        .attr("x", 35)
        .attr("y", 5)
        .attr("class", "legend-label")
        .text("Annual temperature anomaly");

    tempLegend.append("line")
        .attr("x1", 280)
        .attr("x2", 305)
        .attr("stroke", "#555")
        .attr("stroke-width", 2)
        .attr("stroke-dasharray", "6,5");

    tempLegend.append("text")
        .attr("x", 315)
        .attr("y", 5)
        .attr("class", "legend-label")
        .text("Long-term trend");

    // Endpoint annotation
    const lastTemp = data[data.length - 1];

    const tempAnnotation = tempChart.append("text")
        .attr("class", "chart-annotation")
        .attr("x", tempX(lastTemp.year) + 10)
        .attr("y", tempY(lastTemp.temperature) - 8)
        .text(`+${lastTemp.temperature.toFixed(2)}°C`);

    const tempYearAnnotation = tempChart.append("text")
        .attr("class", "chart-annotation-sub")
        .attr("x", tempX(lastTemp.year) + 10)
        .attr("y", tempY(lastTemp.temperature) + 12)
        .text(lastTemp.year);

    // Tooltip
    const tempTooltip = d3.select("#temperature-chart")
        .append("div")
        .attr("class", "chart-tooltip")
        .style("display", "none");

    // Vertical hover line
    const tempFocus = tempChart.append("line")
        .attr("class", "focus-line")
        .attr("y1", 0)
        .attr("y2", plotHeight)
        .style("display", "none");

    // Highlighted data point
    const tempFocusPoint = tempChart.append("circle")
        .attr("r", 6)
        .attr("fill", colors.temperature)
        .attr("stroke", "white")
        .attr("stroke-width", 2)
        .style("display", "none");

    // Highlight a specific year
    window.highlightTemperatureYear = function (year) {
        const d = data.find(d => d.year === +year);

        if (!d || d.year > targetYear) {
            window.clearTemperatureHighlight();
            return;
        }

        tempFocus
            .style("display", null)
            .attr("x1", tempX(d.year))
            .attr("x2", tempX(d.year));

        tempFocusPoint
            .style("display", null)
            .attr("cx", tempX(d.year))
            .attr("cy", tempY(d.temperature));
    };

    window.clearTemperatureHighlight = function () {
        tempFocus.style("display", "none");
        tempFocusPoint.style("display", "none");
    };

    // Hover interaction
    tempChart.append("rect")
        .attr("class", "interaction-overlay")
        .attr("width", plotWidth)
        .attr("height", plotHeight)
        .on("mousemove", function (event) {
            if (playing) return;

            const [mouseX] = d3.pointer(event, this);
            const year = Math.round(tempX.invert(mouseX));

            const index = d3.bisector(d => d.year)
                .center(data, year);

            const d = data[index];

            if (!d || d.year > targetYear) {
                window.clearTemperatureHighlight();
                tempTooltip.style("display", "none");

                if (window.clearSeaLevelHighlight) {
                    window.clearSeaLevelHighlight();
                }

                return;
            }

            window.highlightTemperatureYear(d.year);

            const [tipX, tipY] = d3.pointer(
                event, tempTooltip.node().parentNode
            );

            tempTooltip
                .style("display", "block")
                .style("left", `${tipX}px`)
                .style("top", `${tipY}px`)
                .classed("flip", mouseX > plotWidth / 2)
                .html(
                    `<strong>${d.year}</strong><br>
                    Temperature anomaly:
                    +${d.temperature.toFixed(3)}°C`
                );

            // Highlight corresponding year in chart 3
            if (window.highlightSeaLevelYear) {
                window.highlightSeaLevelYear(d.year);
            }
        })
        .on("mouseleave", function () {

            window.clearTemperatureHighlight();
            tempTooltip.style("display", "none");

            if (window.clearSeaLevelHighlight) {
                window.clearSeaLevelHighlight();
            }
        });

    // Update temperature chart based on selected year
    function updateTemperature() {
        const currentData = data.filter(d => d.year <= targetYear);
        const last = currentData[currentData.length - 1];

        // Update temperature line
        tempPath
            .datum(currentData)
            .attr("d", tempLine);

        // Update annual data points
        tempPoints.style("display", d =>
            d.year <= targetYear ? null : "none"
        );

        // Update trend line
        tempTrend
            .datum(currentData)
            .attr("d", d3.line()
                .x(d => tempX(d.year))
                .y(d => tempY(slope * d.year + intercept))
            );

        // Update endpoint annotations
        tempAnnotation
            .attr("x", tempX(last.year) + 10)
            .attr("y", tempY(last.temperature) - 8)
            .text(`+${last.temperature.toFixed(2)}°C`);

        tempYearAnnotation
            .attr("x", tempX(last.year) + 10)
            .attr("y", tempY(last.temperature) + 12)
            .text(last.year);

        window.clearTemperatureHighlight();
        tempTooltip.style("display", "none");

        if (window.clearSeaLevelHighlight) {
            window.clearSeaLevelHighlight();
        }
    }

    // Update timeline
    function updateTimeline() {
        d3.select("#year").property("value", targetYear);
        d3.select("#year-value").text(targetYear);

        updateTemperature();
        updateSeaLevel();
    }

    // Year slider
    d3.select("#year")
        .attr("min", 1979)
        .attr("max", 2020)
        .property("value", targetYear)
        .on("input", function () {
            pauseAnimation();
            targetYear = +this.value;
            updateTimeline();
        });

    // Play/pause button
    d3.select("#play-button")
        .on("click", function () {
            if (playing) {
                pauseAnimation();
            } else {
                playAnimation();
            }
        });

    // Play animation
    function playAnimation() {
        if (targetYear === 2020) {
            targetYear = 1979;
        }

        playing = true;
        d3.select("#play-button").text("Ⅱ Pause");

        updateTimeline();

        timer = setInterval(function () {
            targetYear++;
            updateTimeline();

            if (targetYear >= 2020) {
                pauseAnimation();
            }
        }, 250);
    }

    // Pause animation
    function pauseAnimation() {
        playing = false;
        clearInterval(timer);
        timer = null;

        d3.select("#play-button").text("▶ Play");
    }

    // chart 2: ice sheet mass loss
    const iceSvg = d3.select("#ice-loss-chart")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`);

    const iceChart = iceSvg.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const iceX = d3.scaleLinear()
        .domain(d3.extent(data, d => d.year))
        .range([0, plotWidth]);

    const iceY = d3.scaleLinear()
        .domain([
            0,
            d3.max(data, d => d.greenland + d.antarctica) * 1.1
        ])
        .nice()
        .range([plotHeight, 0]);

    // Stack the two ice-sheet datasets
    const stackedData = d3.stack()
        .keys(["greenland", "antarctica"])(data);

    const iceArea = d3.area()
        .x(d => iceX(d.data.year))
        .y0(d => iceY(d[0]))
        .y1(d => iceY(d[1]))
        .curve(d3.curveMonotoneX);

    // Gridlines
    iceChart.append("g")
        .attr("class", "grid")
        .call(
            d3.axisLeft(iceY)
                .ticks(7)
                .tickSize(-plotWidth)
                .tickFormat("")
        );

    // Draw stacked areas
    iceChart.selectAll(".area")
        .data(stackedData)
        .join("path")
        .attr("class", "area")
        .attr("fill", d => colors[d.key])
        .attr("stroke", d => colors[d.key])
        .attr("stroke-width", 1)
        .attr("d", iceArea);

    // X axis
    iceChart.append("g")
        .attr("class", "axis")
        .attr("transform", `translate(0,${plotHeight})`)
        .call(
            d3.axisBottom(iceX)
                .ticks(9)
                .tickFormat(d3.format("d"))
        );

    // Y axis
    iceChart.append("g")
        .attr("class", "axis")
        .call(
            d3.axisLeft(iceY)
                .ticks(7)
                .tickFormat(d3.format(",.0f"))
        );

    // Axis labels
    iceChart.append("text")
        .attr("class", "axis-label")
        .attr("x", plotWidth / 2)
        .attr("y", plotHeight + 65)
        .attr("text-anchor", "middle")
        .text("Year");

    iceChart.append("text")
        .attr("class", "axis-label")
        .attr("transform", "rotate(-90)")
        .attr("x", -plotHeight / 2)
        .attr("y", -65)
        .attr("text-anchor", "middle")
        .text("Cumulative ice mass lost (Gt)");

    // Legend
    const iceLegend = iceSvg.append("g")
        .attr("transform", `translate(${(width - 275) / 2},28)`);

    const legendData = [
        { name: "Greenland", color: colors.greenland },
        { name: "Antarctica", color: colors.antarctica }
    ];

    const legend = iceLegend.selectAll("g")
        .data(legendData)
        .join("g")
        .attr("transform", (d, i) => `translate(${i * 170},0)`);

    legend.append("rect")
        .attr("width", 17)
        .attr("height", 17)
        .attr("fill", d => d.color);

    legend.append("text")
        .attr("x", 25)
        .attr("y", 14)
        .attr("class", "legend-label")
        .text(d => d.name);

    // Endpoint annotations
    const lastIce = data[data.length - 1];

    const iceAnnotations = [
        {
            name: "Greenland",
            value: lastIce.greenland,
            position: lastIce.greenland / 2
        },
        {
            name: "Antarctica",
            value: lastIce.antarctica,
            position: lastIce.greenland + lastIce.antarctica / 2
        },
        {
            name: "Combined",
            value: lastIce.greenland + lastIce.antarctica,
            position: lastIce.greenland + lastIce.antarctica
        }
    ];

    const iceLabels = iceChart.selectAll(".ice-label")
        .data(iceAnnotations)
        .join("g")
        .attr("class", "ice-label")
        .attr("transform", d =>
            `translate(${plotWidth + 12},${iceY(d.position)})`
        );

    iceLabels.append("text")
        .attr("class", "chart-annotation")
        .text(d => d.name);

    iceLabels.append("text")
        .attr("class", "chart-annotation-sub")
        .attr("y", 19)
        .text(d => `${d3.format(",.0f")(d.value)} Gt`);

    // Ice chart tooltip
    const iceTooltip = d3.select("#ice-loss-chart")
        .append("div")
        .attr("class", "chart-tooltip")
        .style("display", "none");

    const iceFocus = iceChart.append("line")
        .attr("class", "focus-line")
        .attr("y1", 0)
        .attr("y2", plotHeight)
        .style("display", "none");

    // Hover interaction
    iceChart.append("rect")
        .attr("class", "interaction-overlay")
        .attr("width", plotWidth)
        .attr("height", plotHeight)
        .on("mousemove", function (event) {

            // viewBox units, used for the scales and focus line
            const [mouseX] = d3.pointer(event, this);
            const year = Math.round(iceX.invert(mouseX));

            const index = d3.bisector(d => d.year).center(data, year);
            const d = data[index];

            if (!d) return;

            iceFocus
                .style("display", null)
                .attr("x1", iceX(d.year))
                .attr("x2", iceX(d.year));

            // CSS pixels relative to the chart container, used for the tooltip
            const [tipX, tipY] = d3.pointer(event, iceTooltip.node().parentNode);

            iceTooltip
                .style("display", "block")
                .style("left", `${tipX}px`)
                .style("top", `${tipY}px`)
                .classed("flip", mouseX > plotWidth / 2)
                .html(
                    `<strong>${d.year}</strong><br>
                    Greenland: ${d3.format(",.1f")(d.greenland)} Gt<br>
                    Antarctica: ${d3.format(",.1f")(d.antarctica)} Gt<br>
                    Combined: ${d3.format(",.1f")(d.greenland + d.antarctica)} Gt`
                );
        })
        .on("mouseleave", function () {
            iceFocus.style("display", "none");
            iceTooltip.style("display", "none");
        });


    // chart 3: global sea level rise
    const seaSvg = d3.select("#sea-level-chart")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`);

    const seaChart = seaSvg.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const seaX = d3.scaleLinear()
        .domain(d3.extent(data, d => d.year))
        .range([0, plotWidth]);

    const seaY = d3.scaleLinear()
        .domain([
            0,
            d3.max(data, d => d.seaLevel) * 1.1
        ])
        .nice()
        .range([plotHeight, 0]);

    // Gridlines
    seaChart.append("g")
        .attr("class", "grid")
        .call(
            d3.axisLeft(seaY)
                .ticks(7)
                .tickSize(-plotWidth)
                .tickFormat("")
        );

    // Line generator
    const seaLine = d3.line()
        .x(d => seaX(d.year))
        .y(d => seaY(d.seaLevel))
        .curve(d3.curveMonotoneX);

    // Draw line
    const seaPath = seaChart.append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", colors.seaLevel)
        .attr("stroke-width", 3.5)
        .attr("d", seaLine);

    // Data points
    const seaPoints = seaChart.selectAll(".sea-point")
        .data(data)
        .join("circle")
        .attr("class", "sea-point")
        .attr("cx", d => seaX(d.year))
        .attr("cy", d => seaY(d.seaLevel))
        .attr("r", 3)
        .attr("fill", colors.seaLevel);

    // Calculate linear regression
    const meanSeaYear = d3.mean(data, d => d.year);
    const meanSeaLevel = d3.mean(data, d => d.seaLevel);

    const seaSlope = d3.sum(data, d =>
        (d.year - meanSeaYear) * (d.seaLevel - meanSeaLevel)
    ) / d3.sum(data, d =>
        Math.pow(d.year - meanSeaYear, 2)
    );

    const seaIntercept = meanSeaLevel - seaSlope * meanSeaYear;

    // Long-term trend line
    const seaTrend = seaChart.append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", "#555")
        .attr("stroke-width", 2)
        .attr("stroke-dasharray", "6,5")
        .attr("d", d3.line()
            .x(d => seaX(d.year))
            .y(d => seaY(seaSlope * d.year + seaIntercept))
        );

    // X axis
    seaChart.append("g")
        .attr("class", "axis")
        .attr("transform", `translate(0,${plotHeight})`)
        .call(
            d3.axisBottom(seaX)
                .ticks(9)
                .tickFormat(d3.format("d"))
        );

    // Y axis
    seaChart.append("g")
        .attr("class", "axis")
        .call(
            d3.axisLeft(seaY)
                .ticks(7)
                .tickFormat(d => `${d}`)
        );

    // Axis labels
    seaChart.append("text")
        .attr("class", "axis-label")
        .attr("x", plotWidth / 2)
        .attr("y", plotHeight + 65)
        .attr("text-anchor", "middle")
        .text("Year");

    seaChart.append("text")
        .attr("class", "axis-label")
        .attr("transform", "rotate(-90)")
        .attr("x", -plotHeight / 2)
        .attr("y", -65)
        .attr("text-anchor", "middle")
        .text("Sea-level change (mm)");

    // Legend
    const seaLegend = seaSvg.append("g")
        .attr("transform", `translate(${(width - 420) / 2},28)`);

    seaLegend.append("line")
        .attr("x2", 25)
        .attr("stroke", colors.seaLevel)
        .attr("stroke-width", 3);

    seaLegend.append("text")
        .attr("x", 35)
        .attr("y", 5)
        .attr("class", "legend-label")
        .text("Sea level change since 1979");

    seaLegend.append("line")
        .attr("x1", 280)
        .attr("x2", 305)
        .attr("stroke", "#555")
        .attr("stroke-width", 2)
        .attr("stroke-dasharray", "6,5");

    seaLegend.append("text")
        .attr("x", 315)
        .attr("y", 5)
        .attr("class", "legend-label")
        .text("Long-term trend");

    // Endpoint annotation
    const lastSea = data[data.length - 1];

    const seaEndpoint = seaChart.append("circle")
        .attr("cx", seaX(lastSea.year))
        .attr("cy", seaY(lastSea.seaLevel))
        .attr("r", 5)
        .attr("fill", colors.seaLevel);

    const seaAnnotation = seaChart.append("text")
        .attr("class", "chart-annotation")
        .attr("x", seaX(lastSea.year) + 10)
        .attr("y", seaY(lastSea.seaLevel) - 8)
        .text(`${d3.format(".1f")(lastSea.seaLevel)} mm`);

    const seaYearAnnotation = seaChart.append("text")
        .attr("class", "chart-annotation-sub")
        .attr("x", seaX(lastSea.year) + 10)
        .attr("y", seaY(lastSea.seaLevel) + 12)
        .text(`${lastSea.year}`);

    // Sea-level tooltip
    const seaTooltip = d3.select("#sea-level-chart")
        .append("div")
        .attr("class", "chart-tooltip")
        .style("display", "none");

    const seaFocus = seaChart.append("line")
        .attr("class", "focus-line")
        .attr("y1", 0)
        .attr("y2", plotHeight)
        .style("display", "none");

    // Highlighted data point
    const seaFocusPoint = seaChart.append("circle")
        .attr("r", 6)
        .attr("fill", colors.seaLevel)
        .attr("stroke", "white")
        .attr("stroke-width", 2)
        .style("display", "none");

    // Hover interaction
    seaChart.append("rect")
        .attr("class", "interaction-overlay")
        .attr("width", plotWidth)
        .attr("height", plotHeight)
        .on("mousemove", function (event) {
            if (playing) return;

            // viewBox units, used for the scales and focus line
            const [mouseX] = d3.pointer(event, this);
            const year = Math.round(seaX.invert(mouseX));

            const index = d3.bisector(d => d.year).center(data, year);
            const d = data[index];

            if (!d || d.year > targetYear) {
                window.clearSeaLevelHighlight();
                seaTooltip.style("display", "none");
                window.clearTemperatureHighlight();
                return;
            }

            window.highlightSeaLevelYear(d.year);

            // CSS pixels relative to the chart container, used for the tooltip
            const [tipX, tipY] = d3.pointer(event, seaTooltip.node().parentNode);

            seaTooltip
                .style("display", "block")
                .style("left", `${tipX}px`)
                .style("top", `${tipY}px`)
                .classed("flip", mouseX > plotWidth / 2)
                .html(
                    `<strong>${d.year}</strong><br>
                    Sea-level change: ${d3.format(".1f")(d.seaLevel)} mm`
                );

            // hover over chart 3 highlights chart 1
            if (window.highlightTemperatureYear) {
                window.highlightTemperatureYear(d.year);
            }
        })
        .on("mouseleave", function () {

            window.clearSeaLevelHighlight();
            seaTooltip.style("display", "none");

            // Clear the corresponding highlight in chart 1 if connected
            if (window.clearTemperatureHighlight) {
                window.clearTemperatureHighlight();
            }
        });

    // Add window.highlightTemperatureYear(year) and window.clearTemperatureHighlight() to 
    // let Chart 3 highlight/clear the matching year on Chart 1

    // Allows chart 1 to highlight a year in chart 3
    window.highlightSeaLevelYear = function (year) {
        const d = data.find(d => d.year === +year);

        if (!d || d.year > targetYear) {
            window.clearSeaLevelHighlight();
            return;
        }

        seaFocus
            .style("display", null)
            .attr("x1", seaX(d.year))
            .attr("x2", seaX(d.year));

        seaFocusPoint
            .style("display", null)
            .attr("cx", seaX(d.year))
            .attr("cy", seaY(d.seaLevel));
    };

    window.clearSeaLevelHighlight = function () {
        seaFocus.style("display", "none");
        seaFocusPoint.style("display", "none");
    };

    // Update sea-level chart based on selected year
    function updateSeaLevel() {
        const currentData = data.filter(d => d.year <= targetYear);
        const last = currentData[currentData.length - 1];

        // Update sea-level line
        seaPath
            .datum(currentData)
            .attr("d", seaLine);

        // Update annual data points
        seaPoints.style("display", d =>
            d.year <= targetYear ? null : "none"
        );

        // Update trend line to match the years currently shown
        seaTrend
            .datum(currentData)
            .attr("d", d3.line()
                .x(d => seaX(d.year))
                .y(d => seaY(seaSlope * d.year + seaIntercept))
            );

        // Update endpoint circle
        seaEndpoint
            .attr("cx", seaX(last.year))
            .attr("cy", seaY(last.seaLevel));

        // Update endpoint annotations
        seaAnnotation
            .attr("x", seaX(last.year) + 10)
            .attr("y", seaY(last.seaLevel) - 8)
            .text(`${d3.format(".1f")(last.seaLevel)} mm`);

        seaYearAnnotation
            .attr("x", seaX(last.year) + 10)
            .attr("y", seaY(last.seaLevel) + 12)
            .text(last.year);

        window.clearSeaLevelHighlight();
        seaTooltip.style("display", "none");
    }
    // Initialize timeline
    updateTimeline();

}).catch(error => {
    console.error("Error loading climate data:", error);

    d3.select("#ice-loss-chart")
        .text("Unable to load climate data. Check the CSV file path.");

    d3.select("#sea-level-chart")
        .text("Unable to load climate data. Check the CSV file path.");
});