(async function () {
  const el = document.getElementById('chart');
  if (!el) return;
  const message = document.getElementById('chart-message');
  const colors = ['#36c9ae','#62a9f5','#f5b95e','#a897fa','#f18391','#66d5e4','#96d27e','#ed99d3','#a2b5d3','#dbbd85'];
  const ink = '#c5d3e4', gridLine = '#29394d';
  const axis = {axisLabel:{color:ink}, axisLine:{lineStyle:{color:gridLine}}, splitLine:{lineStyle:{color:gridLine}}};
  function format(n) { return Number(n || 0).toLocaleString('zh-CN'); }
  function metric(id, value) { document.getElementById(id).textContent = format(value); }
  try {
    const response = await fetch(el.dataset.url);
    if (!response.ok) throw new Error('数据接口请求失败，请检查 MySQL 连接和表结构。');
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('数据格式不正确。');
    if (!data.length) { message.textContent = '暂无订单统计数据。'; return; }
    metric('metric-count', data.length);
    metric('metric-sum', data.reduce((sum, r) => sum + Number(r.num || 0), 0));
    metric('metric-max', Math.max(...data.map(r => Number(r.num || 0))));
    const chart = echarts.init(el);
    let option = {color:colors, textStyle:{color:ink}, tooltip:{trigger:'item'}};
    const kind = el.dataset.kind;
    if (kind === 'pie') {
      option.legend = {type:'scroll', orient:'vertical', right:12, top:'middle', width:'32%', textStyle:{color:ink}};
      option.series = [{type:'pie', radius:['34%','70%'], center:['34%','50%'],
        avoidLabelOverlap:true, label:{show:false}, emphasis:{label:{show:true, fontSize:15, color:'#fff'}},
        data:data.map(r => ({name:r.cancelreason, value:r.num}))}];
    } else if (kind === 'bar') {
      const rows = [...data].reverse();
      option.tooltip = {trigger:'axis', axisPointer:{type:'shadow'}};
      option.grid = {left:20,right:55,top:20,bottom:35,containLabel:true};
      option.xAxis = {...axis,type:'value'};
      option.yAxis = {...axis,type:'category',data:rows.map(r => r.districtname),axisLabel:{color:ink, fontSize:11}};
      option.series = [{type:'bar',barMaxWidth:24,itemStyle:{color:colors[0],borderRadius:[0,5,5,0]},data:rows.map(r => r.num)}];
    } else if (kind === 'map') {
      const response = await fetch(el.dataset.map);
      if (!response.ok) throw new Error('湖南省地图加载失败。');
      const geo = await response.json();
      echarts.registerMap('湖南省', geo);
      const mapped = data.map(r => ({name:String(r.city || '').replace(/^湖南省/,''), value:r.num}));
      option.tooltip = {trigger:'item', formatter:p => p.name + '：' + format(p.value) + ' 单'};
      option.visualMap = {min:0,max:Math.max(1,...mapped.map(r => Number(r.value || 0))),
        left:20,bottom:16,calculable:true,textStyle:{color:ink},inRange:{color:['#173b53','#238c91','#5ee0b4','#e2f7a4']}};
      option.series = [{type:'map',map:'湖南省',roam:true,zoom:1.05,
        label:{show:true,color:'#eff8ff',fontSize:11},itemStyle:{areaColor:'#173b53',borderColor:'#83c5cf'},
        emphasis:{label:{show:true,color:'#fff'},itemStyle:{areaColor:'#408c97'}},data:mapped}];
    } else if (kind === 'line') {
      const cities = [...new Set(data.map(r => r.city))].sort();
      const lookup = new Map(data.map(r => [r.city + '\t' + Number(r.hour), Number(r.num)]));
      const hours = Array.from({length:24}, (_,i) => i);
      option.tooltip = {trigger:'axis'};
      option.legend = {type:'scroll',top:0,textStyle:{color:ink}};
      option.grid = {left:55,right:25,top:62,bottom:45};
      option.xAxis = {...axis,type:'category',name:'小时',data:hours};
      option.yAxis = {...axis,type:'value',name:'订单数'};
      option.series = cities.map(city => ({name:city,type:'line',showSymbol:false,
        data:hours.map(h => lookup.get(city + '\t' + h) || 0)}));
    } else if (kind === 'hist') {
      const rows = [...data].sort((a,b) => String(a.time).localeCompare(String(b.time)));
      option.tooltip = {trigger:'axis',axisPointer:{type:'shadow'}};
      option.grid = {left:55,right:28,top:25,bottom:85};
      option.xAxis = {...axis,type:'category',data:rows.map(r => r.time),axisLabel:{color:ink,hideOverlap:true}};
      option.yAxis = {...axis,type:'value',name:'订单数'};
      option.dataZoom = [{type:'inside'},{type:'slider',bottom:18,borderColor:gridLine,textStyle:{color:ink}}];
      option.series = [{type:'bar',itemStyle:{color:colors[0]},data:rows.map(r => r.num)}];
    }
    chart.setOption(option);
    window.addEventListener('resize', () => chart.resize());
  } catch (error) {
    message.textContent = error.message || '图表加载失败。';
  }
})();
