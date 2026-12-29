// =====================================================================
// 8-CHAPTER SCENE LEDGER, GALLERY, LÌ XÌ POEMS & STUDENT WISHES
// =====================================================================

export const CHAPTERS = [
  {
    id: 'ch-01',
    num: '01',
    label: 'Khai Xuân',
    camera: {
      pos: [0, 4.1, 24.5],
      target: [0, 3.6, 0],
      fov: 46,
      mobile: { pos: [0, 4.8, 31.0], target: [0, 3.5, 0], fov: 56 }
    }
  },
  {
    id: 'ch-02',
    num: '02',
    label: 'Tri Ân Thầy',
    camera: {
      pos: [0.95, 3.65, 5.75],
      target: [1.15, 3.55, -0.55],
      fov: 44,
      mobile: { pos: [0, 3.65, 6.2], target: [0, 3.15, -0.55], fov: 54 }
    }
  },
  {
    id: 'ch-03',
    num: '03',
    label: 'Bức Cuốn Xuân',
    camera: {
      pos: [-0.95, 3.5, 5.75],
      target: [-4.15, 3.35, 0.42],
      fov: 46,
      mobile: { pos: [-1.2, 3.5, 6.2], target: [-3.75, 2.9, 0.42], fov: 56 }
    }
  },
  {
    id: 'ch-04',
    num: '04',
    label: 'Trà Sen Tết',
    camera: {
      pos: [1.15, 2.55, 5.75],
      target: [4.25, 2.15, 0.55],
      fov: 46,
      mobile: { pos: [1.4, 2.75, 6.2], target: [3.85, 1.85, 0.55], fov: 56 }
    }
  },
  {
    id: 'ch-05',
    num: '05',
    label: 'Bộ Sưu Tập',
    camera: {
      pos: [0, 6.8, 25.0],
      target: [0, 3.4, 2.0],
      fov: 48,
      mobile: { pos: [0, 7.6, 29.5], target: [0, 3.2, 2.0], fov: 56 }
    }
  },
  {
    id: 'ch-06',
    num: '06',
    label: 'Hái Lộc Xuân',
    camera: {
      pos: [0, 3.25, 15.6],
      target: [0, 2.75, 9.8],
      fov: 44,
      mobile: { pos: [0, 3.6, 18.8], target: [0, 2.5, 9.8], fov: 54 }
    }
  },
  {
    id: 'ch-07',
    num: '07',
    label: 'Hoa Đăng Hồ',
    camera: {
      pos: [4.8, 3.2, 18.8],
      target: [-1.6, 2.8, 1.0],
      fov: 46,
      mobile: { pos: [3.2, 3.6, 23.0], target: [-0.8, 2.6, 1.0], fov: 56 }
    }
  },
  {
    id: 'ch-08',
    num: '08',
    label: 'Pháo Hoa 2027',
    camera: {
      pos: [0, 5.8, 25.5],
      target: [0, 7.2, -4.0],
      fov: 50,
      mobile: { pos: [0, 6.8, 31.0], target: [0, 7.0, -4.0], fov: 60 }
    }
  }
];

export const GALLERY_ITEMS = [
  {
    src: 'assets/art-kim-duong.webp',
    title: 'Kim Dương Đinh Mùi 2027',
    desc: 'Linh vật sơn mài dát vàng biểu trưng cho trí tuệ, điềm lành và sự thịnh vượng.',
    fallback: 'linear-gradient(135deg, #6E1414, #C69628)'
  },
  {
    src: 'assets/art-tra-sen.webp',
    title: 'Lộc Xuân & Trà Sen',
    desc: 'Tách trà sen thơm dịu bên những phong bao đỏ thắm đầu năm mới.',
    fallback: 'linear-gradient(135deg, #9A2B22, #E6B55E)'
  },
  {
    src: 'assets/art-banh-chung.webp',
    title: 'Hương Vị Bánh Chưng',
    desc: 'Nếp thơm lá dong, giò lụa dưa món — đậm đà tình thân ngày Tết cổ truyền.',
    fallback: 'linear-gradient(135deg, #2C5E3B, #D6A954)'
  },
  {
    src: 'assets/art-pho-hoa.webp',
    title: 'Phố Hoa Ngày Xuân',
    desc: 'Sắc cúc vàng rực nắng và tà áo dài thướt tha rộn ràng phố xuân Việt.',
    fallback: 'linear-gradient(135deg, #E8B838, #D45F74)'
  },
  {
    src: 'assets/thay-hieu.jpg?v=9',
    title: 'Thầy Lê Trung Hiếu Kính Mến',
    desc: 'Người Thầy tận tâm truyền lửa tri thức và niềm say mê học hỏi.',
    isPortrait: true,
    fallback: 'linear-gradient(135deg, #3D7199, #F5E6CC)'
  },
  {
    src: 'assets/art-thiep-hoang-kim.webp',
    title: 'Thiệp Xuân Hoàng Kim',
    desc: 'Song hạc bay giữa mây vàng, hoa mai hoa đào nở rộ chúc phúc an khang.',
    fallback: 'linear-gradient(135deg, #8B1A1A, #D4AF37)'
  }
];

export const LIXI_ITEMS = [
  {
    id: 'tri',
    word: 'TRÍ',
    sub: 'Sáng suốt · Uyên bác',
    title: 'Phong Bao Trí Tuệ',
    poem: [
      'Đèn khuya soi tỏ trang thư cũ,',
      'Nắng sớm bừng khai ý mới đầy.',
      'Chúc Thầy trí sáng ngời nghiên cứu,',
      'Vững bước vinh quang rạng tháng ngày.'
    ],
    meaning: 'Kính chúc Thầy luôn minh mẫn, thăng hoa trong giảng dạy và gặt hái thêm nhiều công trình khoa học xuất sắc năm 2027.'
  },
  {
    id: 'tam',
    word: 'TÂM',
    sub: 'An nhiên · Bao dung',
    title: 'Phong Bao Tâm An',
    poem: [
      'Gió xuân nhẹ thổi bên thềm vắng,',
      'Hương bưởi thơm lừng nét bình yên.',
      'Chúc Thầy tâm tĩnh lòng thư thái,',
      'Bốn mùa vui vẻ chẳng ưu phiền.'
    ],
    meaning: 'Kính chúc Thầy luôn giữ trọn sự an yên trong tâm hồn, niềm vui giản dị và ấm áp bên gia đình, học trò.'
  },
  {
    id: 'khang',
    word: 'KHANG',
    sub: 'Sức khỏe · Trường thọ',
    title: 'Phong Bao An Khang',
    poem: [
      'Mai vàng hé nụ chào năm mới,',
      'Sức khỏe dồi dào tựa núi xanh.',
      'Chúc Thầy dẻo dai bền tâm lực,',
      'Vững chãi trên bục giảng thanh bình.'
    ],
    meaning: 'Kính chúc Thầy dồi dào sức khỏe, tinh thần phấn chấn và luôn tràn đầy năng lượng suốt bốn mùa xuân hạ thu đông.'
  },
  {
    id: 'dat',
    word: 'ĐẠT',
    sub: 'Thành công · Viên mãn',
    title: 'Phong Bao Thành Đạt',
    poem: [
      'Pháo hoa rực sáng trời Giao Thừa,',
      'Đinh Mùi khai vận mở tương lai.',
      'Chúc Thầy vạn sự đều như ý,',
      'Công thành danh toại phúc lâu dài.'
    ],
    meaning: 'Kính chúc mọi dự định và tâm huyết của Thầy trong năm Đinh Mùi 2027 đều viên mãn, hanh thông và thành công rực rỡ.'
  }
];

export const STUDENT_WISHES = [
  {
    quote: 'Kính chúc Thầy Lê Trung Hiếu một năm Đinh Mùi 2027 dồi dào sức khỏe, an khang thịnh vượng và luôn ngập tràn niềm vui bên gia đình thân yêu.',
    author: '— Tập thể học trò kính chúc'
  },
  {
    quote: 'Cảm ơn Thầy đã luôn kiên nhẫn chỉ bảo và truyền cảm hứng cho chúng em trên từng chặng đường học tập. Chúc Thầy năm mới vạn sự hanh thông!',
    author: '— Lời tri ân từ lớp'
  },
  {
    quote: 'Mong ngọn lửa nhiệt huyết trong mỗi bài giảng của Thầy mãi tỏa sáng. Kính chúc Thầy thêm nhiều công trình nghiên cứu thành công trong năm 2027.',
    author: '— Thế hệ sinh viên yêu quý Thầy'
  },
  {
    quote: 'Xuân sang hoa mai nở rộ bên hiên, chúc Thầy mỗi ngày đến lớp đều thật nhẹ nhàng, thư thái và luôn nở nụ cười rạng rỡ.',
    author: '— Gửi tặng Thầy Hiếu kính mến'
  },
  {
    quote: 'Chúc Thầy và gia đình một cái Tết thật đong đầy, sum vầy ấm áp, tài lộc tấn tới và phúc đức viên mãn suốt cả năm.',
    author: '— Kính chúc Xuân Đinh Mùi 2027'
  },
  {
    quote: 'Dù mai này mỗi đứa đi một phương, chúng em vẫn mãi trân trọng những bài học quý báu của Thầy. Chúc Thầy năm mới bình an và rực rỡ!',
    author: '— Mãi nhớ ơn Thầy'
  }
];
