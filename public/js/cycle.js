
function saveCycle(userId, cycle) {
    localStorage.setItem(
        `cycle:${userId}`,
        JSON.stringify(cycle)
    );
}

function getCycle(userId) {
    const data = localStorage.getItem(`cycle:${userId}`);

    return data ? JSON.parse(data) : null;
}

//delete cycle 
function deleteCycle(userId) {
    localStorage.removeItem(`cycle:${userId}`);
}


function validateCycle(cycle) {
    if (!cycle) return false;

    //object destructuring
    const {
        lastPeriodStart,
        cycleLength,
        periodDuration
    } = cycle;

    return (
        typeof lastPeriodStart === "string" &&
        dayjs(lastPeriodStart).isValid() &&
        dayjs(lastPeriodStart).format("YYYY-MM-DD") === lastPeriodStart &&
        Number.isInteger(cycleLength) &&
        Number.isInteger(periodDuration) &&
        cycleLength >= 15 &&
        cycleLength <= 90 &&
        periodDuration >= 1 &&
        periodDuration <= 30 &&
        cycleLength > periodDuration
    );
}

//prediction function
function predictCycle(cycle) {
    const start = dayjs(cycle.lastPeriodStart);

    const nextPeriod = start.add(cycle.cycleLength, "day");

    const menstrualEnd = start.add(cycle.periodDuration, "day");

    const ovulation = nextPeriod.subtract(14, "day");

    return {
        start: start.format("YYYY-MM-DD"),
        menstrualEnd: menstrualEnd.format("YYYY-MM-DD"),
        ovulation: ovulation.format("YYYY-MM-DD"),
        nextPeriod: nextPeriod.format("YYYY-MM-DD")
    };
}

//mark different phases with different colors 
//make it obvious visually for users
function generateCycleEvents(cycle) {
    const prediction = predictCycle(cycle);

    if (cycle.cycleLength <= cycle.periodDuration + 14) {
        return [
            {
                title: "Menstrual Phase",
                start: prediction.start,
                end: prediction.menstrualEnd,
                display: "background",
                backgroundColor: "#B85C75",
                allDay: true
            }
        ];
    }
    return [
        {
            title: "Menstrual Phase",
            start: prediction.start,
            end: prediction.menstrualEnd,
            display: "background",
            backgroundColor: "#B85C75",
            allDay: true
        },
        {
            title: "Follicular Phase",
            start: prediction.menstrualEnd,
            end: prediction.ovulation,
            display: "background",
            backgroundColor: "#F0DDE2",
            allDay: true
        },
        {
            title: "Estimated Ovulation",
            start: prediction.ovulation,
            end: dayjs(prediction.ovulation)
                .add(1, "day").format("YYYY-MM-DD"),
            display: "background",
            backgroundColor: "#CF9AA3",
            allDay: true
        },
        {
            title: "Luteal Phase",
            start: dayjs(prediction.ovulation)
                .add(1, "day").format("YYYY-MM-DD"),
            end: prediction.nextPeriod,
            display: "background",
            backgroundColor: "#E2B9C4",
            allDay: true
        }
    ];
}


/** PRORITIZED ACTUAL PERIOD START DATE 
 *  THEN IS THE PEDICT DATE 
 *
 */
function generateMultipleCycles(cycle, startDate, endDate, actualPeriodStarts = []) {
    const events = [];

    if (!validateCycle(cycle)) return events;

    const actualStarts = [...new Set(actualPeriodStarts)]
        .filter(date => dayjs(date).isValid())
        .sort()
        .map(date => dayjs(date));


    const anchors = actualStarts.length > 0
        ? actualStarts
        : [dayjs(cycle.lastPeriodStart).startOf("day")];

    const rangeStart = dayjs(startDate).startOf("day");
    const rangeEnd = dayjs(endDate).startOf("day");

    for (let a = 0; a < anchors.length; a++) {

        const anchor = anchors[a];
        const nextAnchor = anchors[a + 1];
    
        const firstCycle = Math.max(
            a === 0 ? -Infinity : 0,
            Math.floor(
                rangeStart.diff(anchor, "day") / cycle.cycleLength
            )
        );
    
        const lastCycle = Math.ceil(
            rangeEnd.diff(anchor, "day") / cycle.cycleLength
        );
    
        for (let i = firstCycle; i < lastCycle; i++) {
    
            const cycleStart = anchor.add(
                i * cycle.cycleLength, "day"
            );
    
            if (nextAnchor && !cycleStart.isBefore(nextAnchor)) {
                break;
            }
            //skip conflicting predicted periods
            if (nextAnchor && i > 0) {
                const remainingDays = nextAnchor.diff(
                    cycleStart, "day"
                );
            
                if (remainingDays < cycle.cycleLength / 2) {
                    break;
                }
            }
    
            const currentCycle = {
                ...cycle,
                lastPeriodStart: cycleStart.format("YYYY-MM-DD")
            };
    
            const cycleEvents = generateCycleEvents(currentCycle);

            for (const event of cycleEvents) {

                 if (nextAnchor) {
                //skip the event if it starts after the real period start date
                  if (!dayjs(event.start).isBefore(nextAnchor)) {
                   continue;
                   }

                  //cut off the event if it ends after the real period start date
                  if (dayjs(event.end).isAfter(nextAnchor)) {
                      event.end = nextAnchor.format("YYYY-MM-DD");
              }
            }

               events.push(event);
             }
        }
    }
    
    return events;

}

const cycleForm = document.getElementById("cycleForm");
const saveButton = document.getElementById("saveCycle");

if (cycleForm && saveButton) {

    const userId = cycleForm.dataset.userId;

    const savedCycle = getCycle(userId);

    if (savedCycle) {
        document.getElementById("lastPeriodStart").value =
            savedCycle.lastPeriodStart;
        
        document.getElementById("cycleLength").value =
            savedCycle.cycleLength;
        
        document.getElementById("periodDuration").value =
            savedCycle.periodDuration;
        }

    cycleForm.addEventListener("submit", (event) => {
        event.preventDefault();
    });

    saveButton.addEventListener("click", () => {

        console.log("Button clicked");

        if (!cycleForm.reportValidity()) return;
        console.log("Form validation passed");

        

        const cycle = {
            lastPeriodStart: document.getElementById("lastPeriodStart").value,

            cycleLength: Number(
                document.getElementById("cycleLength").value
            ),

            periodDuration: Number(
                document.getElementById("periodDuration").value
            )
        };

        if (!validateCycle(cycle)) {
            alert("Please check your cycle settings.");
            return;
        }

        saveCycle(userId, cycle);

        console.log("Cycle settings saved successfully", cycle);
    });
}