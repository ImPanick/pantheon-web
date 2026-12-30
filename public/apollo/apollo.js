// SPDX-License-Identifier: MIT
import { draw } from "../assets/plates.js?v=83ceb212bb13";
const orb = document.querySelector("#orb");
const buttons = document.querySelectorAll(".moods button");
function select(index) {
  draw(orb, "apollo", index);
  buttons.forEach((button,i) => button.setAttribute("aria-pressed", String(i===index)));
}
buttons.forEach((button,index)=>button.addEventListener("click",()=>select(index)));
select(0);
document.documentElement.classList.add("js");
