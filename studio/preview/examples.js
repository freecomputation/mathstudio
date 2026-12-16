/* Static examples for visual testing. Hosts can replace this fixture with their lesson service. */
window.studioExamples = [
  {
    id:'counting', title:'Counting Apples', room:'classroom', icon:'abacus',
    question:'How many apples are there?', choices:['6','7','8'], correct:1,
    hint:'Start at four. Count one more for each apple on the right.',
    why:'Four apples and three more make seven.'
  },
  {
    id:'arithmetic', title:'Star Arrays', room:'classroom', icon:'star',
    question:'How many stars in all?', choices:['15','12','8'], correct:0,
    hint:'Count the stars in one row. How many rows are the same size?',
    why:'Three rows of five stars make 15.'
  },
  {
    id:'fractions', title:'Fun with Fractions', room:'classroom', icon:'pencil',
    question:'Which fraction is shaded?', choices:['1/4','1/2','3/4'], correct:2,
    hint:'Count all the equal parts for the bottom number. Count the yellow parts for the top.',
    why:'Three of four equal parts are yellow.'
  },
  {
    id:'decimals', title:'Tenths', room:'classroom', icon:'calculator',
    question:'Which decimal is shaded?', choices:['0.6','0.4','6.0'], correct:0,
    hint:'One yellow piece is one tenth, or 0.1. Count the yellow pieces.',
    why:'Six tenths is 0.6.'
  },
  {
    id:'geometry', title:'Right Triangles', room:'workshop', icon:'graph',
    question:'How long is the missing side?', choices:['7','5','6'], correct:1,
    hint:'Square the two shorter sides and add. Which length squared gives that sum?',
    why:'3² + 4² = 25, so the missing side is 5.'
  },
  {
    id:'trigonometry', title:'The Sine Ratio', room:'workshop', icon:'map',
    question:'How long is the side opposite 30°?', choices:['10','3','5'], correct:2,
    hint:'The sine of 30° is one half. Multiply that ratio by the hypotenuse.',
    why:'Half of the hypotenuse, 10, is 5.'
  },
  {
    id:'integers', title:'The Number Line', room:'workshop', icon:'pencil',
    question:'Which number is marked?', choices:['−3','3','−2'], correct:0,
    hint:'Start at zero. Each step to the left subtracts one.',
    why:'Three steps left of zero gives −3.'
  },
  {
    id:'algebra', title:'Balance the Scale', room:'workshop', icon:'abacus',
    question:'What is the value of x?', choices:['4','6','3'], correct:2,
    hint:'Take one yellow block off each side. Split what remains into two equal groups.',
    why:'Subtract 1 from 7, then divide 6 by 2.'
  },
  {
    id:'probability', title:'Spin the Wheel', room:'arcade', icon:'play',
    question:'What is the chance of yellow?', choices:['5/8','3/8','1/3'], correct:1,
    hint:'Each slice is equally likely. Count the yellow slices marked with diamonds, then all slices.',
    why:'Three of the eight equal slices are yellow.'
  },
  {
    id:'statistics', title:'Reading Graphs', room:'arcade', icon:'graph',
    question:'How much taller is C than A?', choices:['3','8','5'], correct:2,
    hint:'Read the numbers for bars C and A. Subtract the shorter height from the taller one.',
    why:'C is 8 and A is 3. The difference is 5.'
  },
  {
    id:'functions', title:'Slope of a Line', room:'observatory', icon:'graph',
    question:'What is the slope of the line?', choices:['2','1','3'], correct:0,
    hint:'Move from (0, 1) to (1, 3). Divide the vertical change by the horizontal change.',
    why:'The line rises 2 units for every unit across.'
  },
  {
    id:'calculus', title:'The Tangent', room:'observatory', icon:'star',
    question:'What is the slope of y = x² at x = 1?', choices:['1','2','4'], correct:1,
    hint:'The derivative gives the slope. For y = x², the derivative is 2x. Try x = 1.',
    why:'At x = 1, the derivative 2x equals 2.'
  }
];
window.studioPrizes = ['Counting Frame','Cherry Pie','Solid Shapes','Golden Scale','Lucky Dice','Stargazer'];
