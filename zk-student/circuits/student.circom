pragma circom 2.2.3;


template IsEqual() {
    signal input in[2];
    signal output out;

    signal diff;
    diff <== in[0] - in[1];
    signal inv;
    inv <-- diff != 0 ? 1/diff : 0;

    out <== 1 - diff * inv;
    diff * out === 0;
}

template Hash2() {
    signal input a;
    signal input b;
    signal output out;
    signal s;
    signal t;
    s <== a + b + 7;
    t <== s * s;
    out <== t * s;
}

template Hash3() {
    signal input a;
    signal input b;
    signal input c;
    signal output out;
    signal s;
    signal t;
    s <== a + b + c + 11;
    t <== s * s;
    out <== t * s;
}


template PoseidonRoll(n) {
    signal input arr[n];
    signal output out;

    signal h[n + 1];
    h[0] <== 0;

    component h2[n]; // predeclare all components

    var i;
    for (i = 0; i < n; i++) {
        h2[i] = Hash2();
        h2[i].a <== h[i];
        h2[i].b <== arr[i];
        h[i + 1] <== h2[i].out;
    }
    out <== h[n];
}

template OrMany(n) {
    signal input in[n];
    signal output out;

    signal oneMinus[n];
    signal prod[n + 1];
    prod[0] <== 1;

    var i;
    for (i = 0; i < n; i++) {
        in[i] * (1 - in[i]) === 0;
        oneMinus[i] <== 1 - in[i];
        prod[i + 1] <== prod[i] * oneMinus[i];
    }

    out <== 1 - prod[n];
    out * (1 - out) === 0;
}

template OneHot3() {
    signal input queryType;
    signal output eq0;
    signal output eq1;
    signal output eq2;

    component is0 = IsEqual();
    is0.in[0] <== queryType;
    is0.in[1] <== 0;
    eq0 <== is0.out;

    component is1 = IsEqual();
    is1.in[0] <== queryType;
    is1.in[1] <== 1;
    eq1 <== is1.out;

    component is2 = IsEqual();
    is2.in[0] <== queryType;
    is2.in[1] <== 2;
    eq2 <== is2.out;

    eq0 + eq1 + eq2 === 1;
}

template PoseidonMerklePath(levels) {
    signal input leaf;
    signal input pathElements[levels];
    signal input pathIndex[levels];
    signal output root;

    signal cur[levels + 1];
    cur[0] <== leaf;

    component h[levels];
    signal left[levels];
    signal right[levels];
    signal leftA[levels];
    signal leftB[levels];
    signal rightA[levels];
    signal rightB[levels];

    var i;
    for (i = 0; i < levels; i++) {
        pathIndex[i] * (1 - pathIndex[i]) === 0;

        leftA[i]  <== (1 - pathIndex[i]) * cur[i];
        leftB[i]  <== pathIndex[i] * pathElements[i];
        left[i]   <== leftA[i] + leftB[i];

        rightA[i] <== pathIndex[i] * cur[i];
        rightB[i] <== (1 - pathIndex[i]) * pathElements[i];
        right[i]  <== rightA[i] + rightB[i];

        h[i] = Hash2();
        h[i].a <== left[i];
        h[i].b <== right[i];
        cur[i + 1] <== h[i].out;
    }

    root <== cur[levels];
}


template StudentRecordCircuit() {
    var N_LEVELS = 20;
    var NUM_SEMESTERS = 8;
    var NUM_SUBJECTS = 9;
    var L = NUM_SEMESTERS * NUM_SUBJECTS;
    var U_VALUE = 1;

    signal input anchor;
    signal input grades[L];
    signal input graduated_flag;
    signal input pathElements[N_LEVELS];
    signal input pathIndex[N_LEVELS];
    signal input merkleRoot;
    signal output outRoot;
    outRoot <== merkleRoot;

    signal input queryType;
    signal output result;

    component isU[L]; 
    signal eqBits[L];

    var i;
    for (i = 0; i < L; i++) {
        isU[i] = IsEqual();
        isU[i].in[0] <== grades[i];
        isU[i].in[1] <== U_VALUE;
        eqBits[i] <== isU[i].out;
    }

    component anyU = OrMany(L);
    for (i = 0; i < L; i++) anyU.in[i] <== eqBits[i];
    signal has_backlog;
    has_backlog <== anyU.out;

    component roller = PoseidonRoll(L);
    for (i = 0; i < L; i++) roller.arr[i] <== grades[i];
    signal gradesCommitment;
    gradesCommitment <== roller.out;

    component leafH = Hash3();
    leafH.a <== anchor;
    leafH.b <== graduated_flag;
    leafH.c <== gradesCommitment;
    signal leaf;
    leaf <== leafH.out;

    component mp = PoseidonMerklePath(N_LEVELS);
    mp.leaf <== leaf;
    for (i = 0; i < N_LEVELS; i++) {
        mp.pathElements[i] <== pathElements[i];
        mp.pathIndex[i] <== pathIndex[i];
    }
    //mp.root === merkleRoot;

    component oh = OneHot3();
    oh.queryType <== queryType;

    signal derivedResult;

    signal term0;
    signal term1;
    signal term2;
    signal sum01;

    term0 <== oh.eq0 * has_backlog;
    term1 <== oh.eq1 * graduated_flag;
    term2 <== oh.eq2 * 1;

    sum01 <== term0 + term1;
    derivedResult <== sum01 + term2;


    result <== derivedResult;
    result * (1 - result) === 0;
}

component main = StudentRecordCircuit();
