export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (!['/roulette-pomo','/roulette-pomo/'].includes(path)) return new Response(null,{status:404});
    if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
    return fetch(env.PAGES_ORIGIN, {method:request.method,redirect:'manual'});
  }
};
