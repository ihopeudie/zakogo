const { createApp, ref, computed, onMounted } = Vue;

createApp({
  setup() {
    const games = ref([]);
    const current = ref(null);
    const spinning = ref(false);
    const winner = ref(null);

    const ITEM_WIDTH = 150;
    const SPIN_MS = 3800;
    const COPIES = 12;

    const rouletteEl = ref(null);
    const reelItems = ref([]);
    const reelOffset = ref(0);
    const withTransition = ref(true);
    const winnerIndex = ref(-1);

    let gamesMap = {};
    let spinTimer = null;

    const reelStyle = computed(() => ({
      transform: `translateX(${reelOffset.value}px)`,
      transition: withTransition.value
        ? `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.8, 0.18, 1)`
        : 'none',
    }));

    async function loadGames() {
      const res = await fetch('games.json');
      games.value = await res.json();
      gamesMap = Object.fromEntries(games.value.map((g) => [g.slug, g]));
      if (!current.value && games.value.length) selectGame(games.value[0]);
    }

    function selectGame(game) {
      clearTimeout(spinTimer);
      spinning.value = false;
      winner.value = null;
      winnerIndex.value = -1;
      current.value = game;
      resetReel();
    }

    function buildReel() {
      const specs = current.value.specs;
      const seq = [];
      for (let k = 0; k < COPIES; k++) seq.push(...specs);
      reelItems.value = seq;
    }

    function resetReel() {
      withTransition.value = false;
      buildReel();
      reelOffset.value = 0;
    }

    function pickTarget(index, viewportWidth, itemWidth) {
      const n = current.value.specs.length;
      const totalWidth = COPIES * n * itemWidth;
      const maxStep = Math.max(n, Math.floor((totalWidth - viewportWidth) / itemWidth));
      const step = maxStep - (((maxStep - index) % n) + n) % n;
      const offset = -(step * itemWidth + itemWidth / 2 - viewportWidth / 2);
      return { step, offset };
    }

    function measureItemWidth() {
      const el = document.querySelector('.reel-item');
      return el ? el.getBoundingClientRect().width : ITEM_WIDTH;
    }

    async function roll() {
      if (spinning.value || !current.value) return;
      spinning.value = true;
      winner.value = null;
      winnerIndex.value = -1;

      const index = Math.floor(Math.random() * current.value.specs.length);
      const picked = current.value.specs[index];

      buildReel();
      withTransition.value = false;
      reelOffset.value = 0;

      const viewportWidth = rouletteEl.value
        ? rouletteEl.value.getBoundingClientRect().width
        : 560;
      const itemWidth = measureItemWidth();

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          withTransition.value = true;
          const target = pickTarget(index, viewportWidth, itemWidth);
          reelOffset.value = target.offset;
          spinTimer = setTimeout(() => {
            winnerIndex.value = target.step;
            winner.value = picked;
            spinning.value = false;
          }, SPIN_MS + 60);
        });
      });
    }

    function tabStyle(game) {
      return game.color ? { '--tab-color': game.color } : {};
    }

    onMounted(loadGames);

    return {
      games, current, spinning, winner,
      rouletteEl, reelItems, reelStyle, winnerIndex,
      roll, selectGame, tabStyle,
    };
  },
}).mount('#app');
