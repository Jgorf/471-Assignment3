d3.selectAll('.plot-vis')
    .each(function () {
        d3.select(this)
            .append('svg')
            .attr('viewBox', '0 0 800 470')
            .attr('preserveAspectRatio', 'xMidYMid meet');
    });
