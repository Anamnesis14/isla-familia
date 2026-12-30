# Farm rideable horse — asset and animation license

The new rideable animal in `src/mount-controller.ts` **reuses** the already
bundled `public/models/Horse_White.glb`. No new proprietary art or reference
game model has been imported.

The source artist for the **White Horse** model is Quaternius, whose Ultimate
Animated Animal Pack is released under the **CC0 1.0 Universal** public-domain
dedication:

- Artist / pack: https://quaternius.com/packs/ultimateanimatedanimals.html
- White Horse model listing: https://poly.pizza/m/bEdE4rmZy9
- License: https://creativecommons.org/publicdomain/zero/1.0/

The optimized GLB currently in the repository contains `Idle`, `Eating`,
and `Walk` animation groups. Fast mount movement temporarily speeds up the
walk clip; a distinct gallop animation has **not** yet been added. Production
quality requires a proper mounted-gallop clip, saddle alignment, rider grip
animation, and on-device visual validation.

The user's *Under a Rock* screenshot is a movement-quality reference only;
we do not copy its creature, environment, or animation assets.
