export type SquirrelPose = 'glide' | 'perch' | 'groom' | 'peek';
export const SQUIRREL_FRAME: Record<SquirrelPose, number> = { glide:0, perch:1, groom:2, peek:3 };
export const SQUIRREL_ATLAS_SIZE = { width:360, height:264 } as const;

const tail = '<path d="M-5 2C-12 4-16 0-20-2c-6-2-10 0-11 5 3-2 4 2 8 4 6 3 13 2 18-1Z" fill="#a15a39" stroke="#51322b" stroke-width="1.5"/><path d="M-28 3c7-3 12 6 20 2" fill="none" stroke="#d79059" stroke-width="2" stroke-linecap="round"/>';
const spread = '<path d="M-10 2C-14-1-15-8-17-10q8 3 14 3l8-1 7 3-5 3 4 13q-7-4-15-4L-13 9Z" fill="#edcfa7" stroke="#684637" stroke-width="1.5"/><path d="M-13-7q5 7 11 9m2 2q5 0 7 3" fill="none" stroke="#bf8f69" stroke-width="1.4" stroke-linecap="round"/><path d="m-17-10 3-2 3 2M11 10l-2 3-3-1" fill="none" stroke="#f5dfb9" stroke-width="2" stroke-linecap="round"/>';
const body = '<path d="M-13 4C-14-3-9-7-2-6q9 0 10 7c0 5-7 8-14 7-3 0-5-1-7-4Z" fill="#b9764e" stroke="#593c32" stroke-width="1.5"/><path d="M-11 4q9 1 16-3C4 8-7 9-11 4Z" fill="#ebcfac"/><path d="M-11 0q2-5 9-4" fill="none" stroke="#df9a65" stroke-width="1.6" stroke-linecap="round"/>';
const head = '<circle cx="3" cy="-8" r="3.7" fill="#c78658" stroke="#5c3930" stroke-width="1.4"/><circle cx="4" cy="-8" r="1.65" fill="#e7ae8e"/><path d="M0-2q1-6 7-6 5 0 7 4l4 4-3 3Q6 6 1 2Z" fill="#c5895e" stroke="#5c3930" stroke-width="1.4"/><path d="M5-5q3-3 7-1l2 3-4 1Z" fill="#e5aa70"/><path d="M7 1q5-2 8-1l1 2q-5 3-9 1Z" fill="#f2d9b4"/><circle cx="10" cy="-3" r="1.85" fill="#29232b"/><circle cx="10.6" cy="-3.6" r=".54" fill="#fff6dc"/><circle cx="17" cy="0" r="1.1" fill="#4f312b"/>';
const paws = '<path d="M-9 8h4m7-1 3-2" fill="none" stroke="#633d31" stroke-width="2" stroke-linecap="round"/>';
const groom = '<path d="M2 7q4 0 8-3m-1 3 3-3" fill="none" stroke="#e2ab81" stroke-width="2" stroke-linecap="round"/>';
export function squirrelSVG(pose: SquirrelPose): string {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-33 -14 54 28">' +
    tail + (pose==='glide'?spread:'') + body +
    (pose==='groom'?'<g transform="translate(-1 4) rotate(15)">'+head+'</g>':head) +
    (pose==='groom'?groom:pose==='perch'?paws:'') + '</svg>';
}
