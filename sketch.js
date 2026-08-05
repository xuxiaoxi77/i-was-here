// ======================================================
// I WAS HERE
//
// X = TIME
// Y = PLACE
//
// Present = ●
// Past = ○
//
// ======================================================


// ======================================================
// DATA
// ======================================================

let latitude = null;
let longitude = null;

let locationAccuracy = null;
let locationStatus = "LOCATING...";

let traces = [];

let birthTime = null;

let originLat = null;
let originLon = null;

let lastTraceTime = 0;

let artworkStarted = false;


// ======================================================
// SETTINGS
// ======================================================

const TRACE_INTERVAL = 3000;

const INITIAL_RANGE = 20000;

const NOW_LIMIT = 0.72;

const MAX_GPS_ACCURACY = 200;

const MOVEMENT_THRESHOLD = 5;

const STORAGE_KEY =
  "i_was_here_web_v2";


// ======================================================
// SETUP
// ======================================================

function setup() {

  let canvas =
    createCanvas(
      windowWidth,
      windowHeight
    );


  canvas.parent(
    "artwork"
  );


  pixelDensity(2);

  textFont("Arial");


  // -------------------------
  // LOAD HISTORY
  // -------------------------

  loadHistory();


  // -------------------------
  // ENTER BUTTON
  // -------------------------

  let enterButton =
    document.getElementById(
      "enterButton"
    );


  enterButton.addEventListener(
    "click",
    enterArtwork
  );


  // -------------------------
  // LOCATION
  // -------------------------

  startLocation();


  // ENTER 前暂停动画

  noLoop();

}


// ======================================================
// ENTER ARTWORK
// ======================================================

function enterArtwork() {

  let intro =
    document.getElementById(
      "intro"
    );


  let artwork =
    document.getElementById(
      "artwork"
    );


  // ====================================================
  // FIRST VISIT
  // ====================================================

  if (
    birthTime === null
  ) {

    birthTime =
      Date.now();


    traces = [];


    saveHistory();

  }


  artworkStarted =
    true;


  // ====================================================
  // TRANSITION
  // ====================================================

  intro.classList.add(
    "fade-out"
  );


  artwork.classList.add(
    "visible"
  );


  loop();


  setTimeout(

    () => {

      intro.style.display =
        "none";

    },

    1700

  );

}


// ======================================================
// LOCATION
// ======================================================

function startLocation() {

  if (
    !(
      "geolocation"
      in navigator
    )
  ) {

    locationStatus =
      "PLACE UNKNOWN";

    return;

  }


  navigator.geolocation.watchPosition(

    position => {

      let newLat =
        position.coords.latitude;


      let newLon =
        position.coords.longitude;


      let accuracy =
        position.coords.accuracy;


      locationAccuracy =
        accuracy;


      if (
        accuracy <=
        MAX_GPS_ACCURACY
      ) {

        latitude =
          newLat;


        longitude =
          newLon;


        locationStatus =
          "LOCATED";


        // --------------------------------
        // FIRST PLACE = ORIGIN
        // --------------------------------

        if (
          originLat === null ||
          originLon === null
        ) {

          originLat =
            latitude;


          originLon =
            longitude;


          saveHistory();

        }

      }


      else {

        locationStatus =
          "LOW GPS ACCURACY";

      }

    },


    error => {

      locationStatus =
        "PLACE UNKNOWN";

    },


    {

      enableHighAccuracy:
        true,

      timeout:
        15000,

      maximumAge:
        0

    }

  );

}


// ======================================================
// DRAW
// ======================================================

function draw() {

  if (
    !artworkStarted ||
    birthTime === null
  ) {

    return;

  }


  background(245);


  let now =
    Date.now();


  let nowDate =
    new Date(now);


  // ====================================================
  // LAYOUT
  // ====================================================

  let left =
    width * 0.10;


  let right =
    width * 0.95;


  let top =
    height * 0.18;


  let bottom =
    height * 0.82;


  let axisWidth =
    right - left;


  // ====================================================
  // TITLE
  // ====================================================

  noStroke();

  fill(20);


  textAlign(
    LEFT,
    TOP
  );


  textStyle(BOLD);

  textSize(28);


  text(
    "I WAS HERE",
    left,
    height * 0.07
  );


  textStyle(NORMAL);


  // ====================================================
  // TIME SCALE
  // ====================================================

  let elapsed =
    now -
    birthTime;


  let triggerTime =

    INITIAL_RANGE *

    NOW_LIMIT;


  let visibleRange;


  // --------------------------------
  // FIRST STAGE
  // NOW moves right
  // --------------------------------

  if (
    elapsed <
    triggerTime
  ) {

    visibleRange =
      INITIAL_RANGE;

  }


  // --------------------------------
  // SECOND STAGE
  // TIME scale expands
  // --------------------------------

  else {

    visibleRange =

      elapsed /

      NOW_LIMIT;

  }


  // ====================================================
  // NOW X
  // ====================================================

  let nowProgress =

    elapsed /

    visibleRange;


  let nowX =

    left +

    nowProgress *

    axisWidth;


  // ====================================================
  // CURRENT PLACE
  // ====================================================

  let currentDistance =
    0;


  if (
    latitude !== null &&
    longitude !== null &&
    originLat !== null &&
    originLon !== null
  ) {

    currentDistance =

      distanceMeters(

        originLat,
        originLon,

        latitude,
        longitude

      );


    if (
      currentDistance <
      MOVEMENT_THRESHOLD
    ) {

      currentDistance =
        0;

    }

  }


  // ====================================================
  // PLACE SCALE
  // ====================================================

  let maxDistance =
    20;


  for (
    let p of traces
  ) {

    if (
      p.latitude !== null &&
      p.longitude !== null &&
      originLat !== null &&
      originLon !== null
    ) {

      let d =

        distanceMeters(

          originLat,
          originLon,

          p.latitude,
          p.longitude

        );


      if (
        d >
        maxDistance
      ) {

        maxDistance =
          d;

      }

    }

  }


  if (
    currentDistance >
    maxDistance
  ) {

    maxDistance =
      currentDistance;

  }


  maxDistance *=
    1.15;


  // ====================================================
  // NOW Y
  // ====================================================

  let nowY =

    map(

      currentDistance,

      0,
      maxDistance,

      bottom - 20,
      top + 30

    );


  // ====================================================
  // AXES
  // ====================================================

  drawTimeAxis(

    left,
    right,
    bottom

  );


  drawPlaceAxis(

    left,
    top,
    bottom

  );


  // ====================================================
  // CREATE TRACE
  //
  // Time always leaves a point.
  // ====================================================

  if (

    millis() -
    lastTraceTime >=
    TRACE_INTERVAL

  ) {

    traces.push({

      timestamp:
        now,

      latitude:
        latitude,

      longitude:
        longitude,

      accuracy:
        locationAccuracy

    });


    saveHistory();


    lastTraceTime =
      millis();

  }


  // ====================================================
  // DRAW PAST POINTS
  // ====================================================

  for (
    let p of traces
  ) {


    // --------------------------------
    // X = TIME
    // --------------------------------

    let pointProgress =

      (
        p.timestamp -
        birthTime
      )

      /

      visibleRange;


    let px =

      left +

      pointProgress *

      axisWidth;


    // --------------------------------
    // Y = PLACE
    // --------------------------------

    let distance =
      0;


    if (
      p.latitude !== null &&
      p.longitude !== null &&
      originLat !== null &&
      originLon !== null
    ) {

      distance =

        distanceMeters(

          originLat,
          originLon,

          p.latitude,
          p.longitude

        );


      if (
        distance <
        MOVEMENT_THRESHOLD
      ) {

        distance =
          0;

      }

    }


    let py =

      map(

        distance,

        0,
        maxDistance,

        bottom - 20,
        top + 30

      );


    // --------------------------------
    // AGE
    // --------------------------------

    let age =

      now -
      p.timestamp;


    let relativeAge =

      constrain(

        age /
        visibleRange,

        0,
        1

      );


    // 越久远越小

    let pointSize =

      lerp(

        7,
        1.4,

        pow(
          relativeAge,
          0.7
        )

      );


    // --------------------------------
    // DRAW ○
    // --------------------------------

    if (
      px >= left &&
      px <= right
    ) {

      noFill();

      stroke(35);

      strokeWeight(1);


      circle(

        px,
        py,

        pointSize

      );

    }

  }


  // ====================================================
  // NOW ●
  // ====================================================

  noStroke();

  fill(15);


  circle(

    nowX,
    nowY,

    8

  );


  // ====================================================
  // CURRENT INFORMATION
  // ====================================================

  drawCurrentInformation(

    nowDate,

    nowX,
    nowY,

    currentDistance

  );


  // ====================================================
  // SYSTEM
  // ====================================================

  noStroke();

  fill(50);


  textAlign(
    LEFT,
    TOP
  );


  textSize(8);


  text(

    "X — TIME\n" +
    "Y — PLACE\n" +
    "P — (TIME, PLACE)",

    left,
    bottom + 45

  );

}


// ======================================================
// TIME AXIS
//
// ·      ·     ·    ·   · · ·······────→
//
// dots flow toward the future
// ======================================================

function drawTimeAxis(
  left,
  right,
  y
) {

  let end =
    right - 10;


  let length =
    end - left;


  stroke(45);

  strokeWeight(1);


  let phase =

    (
      millis() *
      0.00003
    )

    % 1;


  let particleCount =
    700;


  for (
    let i = 0;
    i < particleCount;
    i++
  ) {

    let u =

      (
        i /
        particleCount +

        phase
      )

      % 1;


    let mapped =

      1 -

      pow(
        1 - u,
        2.8
      );


    let px =

      left +

      mapped *
      length;


    point(
      px,
      y
    );

  }


  // --------------------------------
  // ARROW
  // --------------------------------

  line(

    right,
    y,

    right - 8,
    y - 4

  );


  line(

    right,
    y,

    right - 8,
    y + 4

  );


  // --------------------------------
  // TIME
  // --------------------------------

  noStroke();

  fill(40);


  textSize(8);


  textAlign(
    RIGHT,
    TOP
  );


  text(

    "TIME",

    right,
    y + 18

  );

}


// ======================================================
// PLACE AXIS
// ======================================================

function drawPlaceAxis(
  x,
  top,
  bottom
) {

  let end =
    top + 10;


  let length =
    bottom - end;


  stroke(45);

  strokeWeight(1);


  let phase =

    (
      millis() *
      0.00003
    )

    % 1;


  let particleCount =
    450;


  for (
    let i = 0;
    i < particleCount;
    i++
  ) {

    let u =

      (
        i /
        particleCount +

        phase
      )

      % 1;


    let mapped =

      1 -

      pow(
        1 - u,
        2.8
      );


    let py =

      bottom -

      mapped *
      length;


    point(
      x,
      py
    );

  }


  // --------------------------------
  // ARROW
  // --------------------------------

  line(

    x,
    top,

    x - 4,
    top + 8

  );


  line(

    x,
    top,

    x + 4,
    top + 8

  );


  // --------------------------------
  // PLACE
  // --------------------------------

  noStroke();

  fill(40);


  push();


  translate(

    x - 20,
    top

  );


  rotate(
    -HALF_PI
  );


  textSize(8);


  textAlign(
    RIGHT,
    CENTER
  );


  text(

    "PLACE",

    0,
    0

  );


  pop();

}


// ======================================================
// CURRENT INFORMATION
// ======================================================

function drawCurrentInformation(

  now,

  nowX,
  nowY,

  currentDistance

) {


  // ====================================================
  // DATE
  // ====================================================

  let dateString =

    now.getFullYear()

    + "."

    + nf(
        now.getMonth() + 1,
        2
      )

    + "."

    + nf(
        now.getDate(),
        2
      );


  // ====================================================
  // TIME
  // ====================================================

  let timeString =

    nf(
      now.getHours(),
      2
    )

    + ":"

    + nf(
        now.getMinutes(),
        2
      )

    + ":"

    + nf(
        now.getSeconds(),
        2
      )

    + "."

    + nf(
        now.getMilliseconds(),
        3
      );


  // ====================================================
  // I AM HERE
  // ====================================================

  noStroke();

  fill(20);


  textAlign(
    LEFT,
    TOP
  );


  textStyle(BOLD);

  textSize(14);


  text(

    "I AM HERE",

    nowX + 15,
    nowY - 5

  );


  // ====================================================
  // DATE / TIME
  // ====================================================

  textStyle(NORMAL);

  textSize(9);


  text(

    dateString +
    "\n" +
    timeString,

    nowX + 15,
    nowY + 17

  );


  // ====================================================
  // LOCATION
  // ====================================================

  if (
    latitude !== null &&
    longitude !== null
  ) {

    let latDirection =

      latitude >= 0
        ? "N"
        : "S";


    let lonDirection =

      longitude >= 0
        ? "E"
        : "W";


    let coordinateString =

      abs(latitude)
        .toFixed(6)

      + "° "

      + latDirection

      + "\n"

      + abs(longitude)
        .toFixed(6)

      + "° "

      + lonDirection;


    text(

      coordinateString,

      nowX + 15,
      nowY + 45

    );


    text(

      currentDistance
        .toFixed(1)

      + " m FROM ORIGIN",

      nowX + 15,
      nowY + 72

    );

  }


  else {

    text(

      locationStatus,

      nowX + 15,
      nowY + 45

    );

  }

}


// ======================================================
// DISTANCE
// ======================================================

function distanceMeters(

  lat1,
  lon1,

  lat2,
  lon2

) {

  const R =
    6371000;


  let phi1 =
    radians(lat1);


  let phi2 =
    radians(lat2);


  let deltaPhi =

    radians(
      lat2 - lat1
    );


  let deltaLambda =

    radians(
      lon2 - lon1
    );


  let a =

    sin(
      deltaPhi / 2
    )

    *

    sin(
      deltaPhi / 2
    )

    +

    cos(phi1)

    *

    cos(phi2)

    *

    sin(
      deltaLambda / 2
    )

    *

    sin(
      deltaLambda / 2
    );


  let c =

    2 *

    atan2(

      sqrt(a),

      sqrt(
        1 - a
      )

    );


  return R * c;

}


// ======================================================
// SAVE HISTORY
// ======================================================

function saveHistory() {

  let data = {

    birthTime:
      birthTime,

    originLat:
      originLat,

    originLon:
      originLon,

    traces:
      traces

  };


  try {

    localStorage.setItem(

      STORAGE_KEY,

      JSON.stringify(
        data
      )

    );

  }


  catch (error) {

    console.log(
      "SAVE ERROR",
      error
    );

  }

}


// ======================================================
// LOAD HISTORY
// ======================================================

function loadHistory() {

  let saved =

    localStorage.getItem(
      STORAGE_KEY
    );


  if (!saved) {

    return;

  }


  try {

    let data =

      JSON.parse(
        saved
      );


    birthTime =

      data.birthTime ??
      null;


    originLat =

      data.originLat ??
      null;


    originLon =

      data.originLon ??
      null;


    traces =

      Array.isArray(
        data.traces
      )

      ?

      data.traces

      :

      [];

  }


  catch (error) {

    console.log(
      "LOAD ERROR",
      error
    );

  }

}


// ======================================================
// RESPONSIVE
// ======================================================

function windowResized() {

  resizeCanvas(

    windowWidth,
    windowHeight

  );

}