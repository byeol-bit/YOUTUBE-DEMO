const express = require('express')
const router = express.Router()
const conn = require('../mariadb')
const { body, param, validationResult } = require('express-validator')
const jwt = require('jsonwebtoken')
const path = require('path')
const dotenv = require('dotenv')
router.use(express.json())
dotenv.config({ path: path.join(__dirname, '..', '.env') })

const validate = (req, res, next) => {
  console.log({
    param: req.param,
    body: req.body
  })
  const err = validationResult(req)

  if (err.isEmpty()) {
    return next()
  } else {
    return res.status(400).json(err.array())
  }


}

// 로그인
router.post(
  '/login',
  [
    body('email').notEmpty().isEmail().withMessage('이메일 형식에 맞지 않습니다.'),
    body('password').notEmpty().isString().withMessage('비밀번호 확인 필요'),
    validate
  ],
  (req, res) => {

    const { email, password } = req.body

    conn.query(`select * from users where email = ?`, [email], (err, results) => {
      if (err) {
        return res.status(500).json({ message: '서버 오류', error: err.message })
      }
      const user = results[0]
      if (user) {
        if (password === user.password) {
          const token = jwt.sign({
            email: user.email,
            name: user.name
          }, process.env.PRIVATE_KEY, {
            expiresIn: '5m',
            issuer: 'devcorse'
          })

          res.cookie("token", token, { httpOnly: true })
          return res.status(200).json({ message: `${user.name}님, 정상 로그인 되었습니다.` })
        } else {
          return res.status(403).json({ message: `이메일 또는 비밀번호가 일치하지 않습니다.` })
        }
      } else {
        return res.status(401).json({ message: `계정이 존재하지 않습니다.` })
      }
    })
  })

// 회원가입
router.post(
  '/join',
  [
    body('email').notEmpty().isEmail().withMessage('이메일 형식에 맞지 않습니다.'),
    body('name').notEmpty().isString().withMessage('이름 확인 필요'),
    body('pwd').notEmpty().isString().withMessage('비밀번호 확인 필요'),
    body('contact').notEmpty().isString().withMessage('연락처 확인 필요'),
    validate
  ],
  (req, res) => {
    const { email, name, pwd, contact } = req.body

    // 아이디 중복 확인
    conn.query(`select * from users where email = ?`, [email], (err, results) => {
      if (err) {
        return res.status(500).json({ message: '서버 오류', error: err.message })
      }

      if (results.length > 0) {
        return res.status(409).json({ message: '해당 이메일은 이미 가입된 이메일입니다.' })
      }

      conn.query('insert into users (email, name, password, contact) values (?, ?, ?, ?)', [email, name, pwd, contact || null], (err, result) => {
        if (err) {
          return res.status(500).json({ message: '회원가입 실패', error: err.message })
        }
        return res.status(201).json({
          message: `${name}님 회원가입을 축하합니다!`,
          id: result.insertId
        })
      })
    })
  })

router.route('/users')
  .get(
    [
      body('email').isEmail().withMessage('이메일 형식에 맞지 않습니다.'),
      validate
    ],
    (req, res) => {
      // 마이페이지 ( 회원 개별 조회 )
      let status = 404
      let data
      const { email } = req.body

      if (email) {
        conn.query(`select * from users where email = ?`, email, (err, results, fields) => {
          if (results) {
            status = 200
            data = results
          } else {
            status = 200
            data = []
          }

          return res.status(status).json(data)
        })
      } else {
        conn.query(`select * from users`, (err, results, fields) => {
          if (results.length > 0) {
            status = 200
            data = results
          } else {
            status = 200
            data = []
          }

          return res.status(status).json(data)
        })
      }
    })
  .delete(
    [
      body('email').notEmpty().isEmail().withMessage('이메일 형식에 맞지 않습니다.'),
      validate
    ],
    (req, res) => {
      // 회원탈퇴
      const { email } = req.body

      conn.query('delete from users where email= ?', [email], (err, results) => {
        if (err) {
          return res.status(500).json({ message: '서버 오류', error: err.message })
        }
        else {
          return res.status(200).json(results)
        }
      })
    })

module.exports = router