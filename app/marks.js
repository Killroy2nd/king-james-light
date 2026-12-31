// [PART: SAVING HIGHLIGHTS, NOTES AND PINS]
// The look of a mark is described in core/marks-check.js. "fav" is a favorite verse
// and "mark" is a bookmark. For "pin", v is how many verses come before it.
// Marks are kept in the browser right away.

let marks = recall("marks", {});
let pending = recall("pending", {});   // id -> mark, or null meaning "delete"  //@ cloud
let cloud = null;                      // cloud collection, once connected  //@ cloud
let uploading = false;  //@ cloud

/* Save or (with null) delete one mark */
function setMark(id, mark) {
  if (mark) marks[id] = mark; else delete marks[id];
  pending[id] = mark; //@ cloud
  remember("marks", marks);
  remember("pending", pending); //@ cloud
  upload(); //@ cloud
  drawTabs();
}

function status(message) { $("status").textContent = message; }
