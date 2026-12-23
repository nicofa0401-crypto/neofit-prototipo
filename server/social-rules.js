// Quem pode ver o quê. As consultas usam estes trechos, com $me para quem pede e $now para a hora atual.
const BLOCKED=who=>`EXISTS(SELECT 1 FROM blocks WHERE (blocker=$me AND blocked=${who}) OR (blocker=${who} AND blocked=$me))`;
const FOLLOWING=who=>`EXISTS(SELECT 1 FROM follows WHERE follower=$me AND followed=${who})`;
const FOLLOWED_BY=who=>`EXISTS(SELECT 1 FROM follows WHERE follower=${who} AND followed=$me)`;
// Amizade é seguir e ser seguido. Os dois lados precisam agir para que ela exista.
const FRIEND=who=>`(${FOLLOWING(who)} AND ${FOLLOWED_BY(who)})`;
const ACTIVE=who=>`(SELECT suspended FROM users WHERE id=${who})=0`;
const MEMBER=community=>`EXISTS(SELECT 1 FROM community_members WHERE community=${community} AND user=$me)`;

const VISIBLE_POST=`(p.removed=0 AND (p.user=$me OR (NOT ${BLOCKED('p.user')} AND ${ACTIVE('p.user')} AND
  (p.audience='public' OR (p.audience='friends' AND ${FRIEND('p.user')}) OR (p.audience='community' AND ${MEMBER('p.community')})))))`;
const VISIBLE_STORY=`(s.removed=0 AND s.expires>$now AND (s.user=$me OR (NOT ${BLOCKED('s.user')} AND ${ACTIVE('s.user')} AND
  ((s.audience='public' AND ${FOLLOWING('s.user')}) OR ${FRIEND('s.user')}))))`;
module.exports={BLOCKED,FOLLOWING,FOLLOWED_BY,FRIEND,ACTIVE,MEMBER,VISIBLE_POST,VISIBLE_STORY};
